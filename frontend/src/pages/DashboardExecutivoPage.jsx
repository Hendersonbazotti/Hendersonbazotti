import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  LayoutDashboard, Users, Target, FileText, GraduationCap, Shield,
  TrendingUp, TrendingDown, AlertTriangle, CheckCircle2, Clock,
  RefreshCw, Award, ChevronRight, Activity, MessageSquare,
  ClipboardList, ArrowUpRight, ArrowDownRight, Minus, Download
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import EmpresaSidebar from '@/components/EmpresaSidebar';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell, PieChart, Pie
} from 'recharts';

const API = process.env.REACT_APP_BACKEND_URL;

const RISK_COLORS = { alto: '#dc2626', medio: '#d97706', baixo: '#059669' };

function KpiCard({ title, value, subtitle, icon: Icon, color, trend, trendLabel }) {
  const colorMap = {
    teal: 'from-teal-500 to-teal-600', blue: 'from-blue-500 to-blue-600',
    amber: 'from-amber-500 to-amber-600', green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600', red: 'from-red-500 to-red-600',
    sky: 'from-sky-500 to-sky-600', indigo: 'from-indigo-500 to-indigo-600',
  };
  return (
    <Card className="border-0 shadow-sm hover:shadow-md transition-shadow" data-testid={`kpi-${title.toLowerCase().replace(/\s/g, '-')}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{title}</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
            {trend !== undefined && (
              <div className={`flex items-center gap-1 mt-1.5 text-xs ${trend > 0 ? 'text-green-600' : trend < 0 ? 'text-red-600' : 'text-slate-400'}`}>
                {trend > 0 ? <ArrowUpRight className="h-3 w-3" /> : trend < 0 ? <ArrowDownRight className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                <span className="font-medium">{Math.abs(trend)}%</span>
                {trendLabel && <span className="text-slate-400">{trendLabel}</span>}
              </div>
            )}
          </div>
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${colorMap[color] || colorMap.teal} flex items-center justify-center shadow-sm`}>
            <Icon className="h-5 w-5 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RiskBar({ setor, risco, nivel, variacao }) {
  return (
    <div className="flex items-center gap-3 py-2" data-testid={`risk-${setor.toLowerCase().replace(/\s/g, '-')}`}>
      <div className="w-40 text-xs text-slate-600 font-medium truncate" title={setor}>{setor}</div>
      <div className="flex-1 h-5 bg-slate-100 rounded-full overflow-hidden relative">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${risco}%`, backgroundColor: RISK_COLORS[nivel] }}
        />
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white mix-blend-difference">
          {risco}
        </span>
      </div>
      <div className={`w-12 text-xs text-right font-medium ${variacao < 0 ? 'text-green-600' : variacao > 0 ? 'text-red-600' : 'text-slate-400'}`}>
        {variacao < 0 ? '' : '+'}{variacao}
      </div>
    </div>
  );
}

function RankingItem({ posicao, setor, score, destaque, isTop }) {
  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg ${isTop ? 'bg-green-50 border border-green-100' : 'bg-red-50 border border-red-100'}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white ${isTop ? 'bg-green-500' : 'bg-red-500'}`}>
        {posicao}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-700">{setor}</p>
        <p className="text-xs text-slate-400">{destaque}</p>
      </div>
      <div className={`text-lg font-bold ${isTop ? 'text-green-600' : 'text-red-600'}`}>{score}</div>
    </div>
  );
}

function ActivityItem({ tipo, descricao, data }) {
  const iconMap = {
    campanha: <ClipboardList className="h-4 w-4 text-teal-500" />,
    documento: <FileText className="h-4 w-4 text-blue-500" />,
    treinamento: <GraduationCap className="h-4 w-4 text-purple-500" />,
    plano: <CheckCircle2 className="h-4 w-4 text-green-500" />,
    alerta: <AlertTriangle className="h-4 w-4 text-red-500" />,
    portal: <Users className="h-4 w-4 text-indigo-500" />,
    sugestao: <MessageSquare className="h-4 w-4 text-amber-500" />,
  };
  const formatDate = (d) => {
    const dt = new Date(d);
    const now = new Date();
    const diff = Math.floor((now - dt) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Hoje';
    if (diff === 1) return 'Ontem';
    if (diff < 7) return `${diff} dias atrás`;
    return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  };
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-slate-100 last:border-0">
      <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center flex-shrink-0">
        {iconMap[tipo] || <Activity className="h-4 w-4 text-slate-400" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-slate-700">{descricao}</p>
        <p className="text-xs text-slate-400 mt-0.5">{formatDate(data)}</p>
      </div>
    </div>
  );
}

const DONUT_COLORS = ['#059669', '#d97706', '#dc2626'];

export default function DashboardExecutivoPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const contentRef = useRef(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API}/api/dashboard-executivo/lar-cooperativa-demo`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(res.data);
    } catch {
      toast.error('Erro ao carregar dashboard');
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const exportarPDF = useCallback(async () => {
    if (!contentRef.current || !data) return;
    setExporting(true);
    toast.info('Gerando PDF... aguarde');

    try {
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).default;

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 12;
      const usableW = pageW - margin * 2;
      let cursorY = margin;

      // ---- HEADER ----
      pdf.setFillColor(15, 118, 110); // teal-700
      pdf.rect(0, 0, pageW, 28, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(18);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Relatório Executivo NR-1', margin, 13);
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.text('LAR Cooperativa Agroindustrial', margin, 20);
      pdf.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, pageW - margin - 60, 20);
      cursorY = 35;

      // ---- KPIs TABLE ----
      pdf.setTextColor(30, 41, 59);
      pdf.setFontSize(13);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Indicadores-Chave (KPIs)', margin, cursorY);
      cursorY += 6;

      const { kpis } = data;
      const progressoGeral = Math.round((kpis.planos_acao_concluidos / kpis.planos_acao_total) * 100);
      const kpiRows = [
        ['Total de Colaboradores', String(kpis.total_colaboradores)],
        ['Taxa de Participação', `${kpis.taxa_participacao}%`],
        ['Índice de Risco Geral', String(kpis.indice_risco_geral)],
        ['Planos de Ação Concluídos', `${kpis.planos_acao_concluidos}/${kpis.planos_acao_total} (${progressoGeral}%)`],
        ['Gestores Treinados', `${kpis.treinamentos_concluidos}/${kpis.treinamentos_total} (${Math.round((kpis.treinamentos_concluidos/kpis.treinamentos_total)*100)}%)`],
        ['Campanhas Realizadas', String(kpis.campanhas_realizadas)],
        ['Documentos Gerados', String(kpis.documentos_gerados)],
      ];

      pdf.setFontSize(9);
      const colW1 = usableW * 0.6;
      const colW2 = usableW * 0.4;
      // header row
      pdf.setFillColor(241, 245, 249);
      pdf.rect(margin, cursorY, usableW, 7, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(71, 85, 105);
      pdf.text('Indicador', margin + 2, cursorY + 5);
      pdf.text('Valor', margin + colW1 + 2, cursorY + 5);
      cursorY += 7;
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(30, 41, 59);
      kpiRows.forEach((row, i) => {
        if (i % 2 === 0) {
          pdf.setFillColor(248, 250, 252);
          pdf.rect(margin, cursorY, usableW, 6, 'F');
        }
        pdf.text(row[0], margin + 2, cursorY + 4);
        pdf.setFont('helvetica', 'bold');
        pdf.text(row[1], margin + colW1 + 2, cursorY + 4);
        pdf.setFont('helvetica', 'normal');
        cursorY += 6;
      });
      cursorY += 6;

      // ---- CAPTURE CHARTS ----
      const captureSection = async (selector) => {
        const el = contentRef.current.querySelector(selector);
        if (!el) return null;
        const canvas = await html2canvas(el, {
          scale: 2,
          backgroundColor: '#ffffff',
          useCORS: true,
          logging: false,
        });
        return canvas;
      };

      // Charts row 1: Evolution + Donut
      const chartsRow1 = contentRef.current.querySelector('[data-pdf="charts-row1"]');
      if (chartsRow1) {
        const canvas = await html2canvas(chartsRow1, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
        const imgData = canvas.toDataURL('image/jpeg', 0.85);
        const imgH = (canvas.height / canvas.width) * usableW;
        if (cursorY + imgH > pageH - margin) { pdf.addPage(); cursorY = margin; }
        pdf.addImage(imgData, 'JPEG', margin, cursorY, usableW, imgH);
        cursorY += imgH + 4;
      }

      // ---- RISCO POR SETOR TABLE ----
      if (cursorY + 80 > pageH - margin) { pdf.addPage(); cursorY = margin; }
      pdf.setFontSize(13);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(30, 41, 59);
      pdf.text('Mapa de Risco por Setor', margin, cursorY);
      cursorY += 6;

      pdf.setFontSize(8);
      pdf.setFillColor(241, 245, 249);
      pdf.rect(margin, cursorY, usableW, 6, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(71, 85, 105);
      pdf.text('Setor', margin + 2, cursorY + 4);
      pdf.text('Índice', margin + usableW * 0.55 + 2, cursorY + 4);
      pdf.text('Nível', margin + usableW * 0.7 + 2, cursorY + 4);
      pdf.text('Variação', margin + usableW * 0.85 + 2, cursorY + 4);
      cursorY += 6;

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(30, 41, 59);
      const nivelColors = { alto: [220, 38, 38], medio: [217, 119, 6], baixo: [5, 150, 105] };
      data.risco_por_setor.forEach((s, i) => {
        if (cursorY + 6 > pageH - margin) { pdf.addPage(); cursorY = margin; }
        if (i % 2 === 0) {
          pdf.setFillColor(248, 250, 252);
          pdf.rect(margin, cursorY, usableW, 6, 'F');
        }
        pdf.setTextColor(30, 41, 59);
        pdf.text(s.setor, margin + 2, cursorY + 4);
        pdf.setFont('helvetica', 'bold');
        pdf.text(String(s.risco), margin + usableW * 0.55 + 2, cursorY + 4);
        // Colored level badge
        const nc = nivelColors[s.nivel] || [100, 100, 100];
        pdf.setFillColor(nc[0], nc[1], nc[2]);
        pdf.roundedRect(margin + usableW * 0.7 + 1, cursorY + 0.5, 14, 5, 1, 1, 'F');
        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(7);
        pdf.text(s.nivel.toUpperCase(), margin + usableW * 0.7 + 3, cursorY + 4);
        pdf.setFontSize(8);
        // Variation
        const varColor = s.variacao < 0 ? [5, 150, 105] : [220, 38, 38];
        pdf.setTextColor(varColor[0], varColor[1], varColor[2]);
        pdf.text(`${s.variacao < 0 ? '' : '+'}${s.variacao}`, margin + usableW * 0.85 + 2, cursorY + 4);
        pdf.setFont('helvetica', 'normal');
        cursorY += 6;
      });
      cursorY += 6;

      // ---- PROGRESSO PLANOS TABLE ----
      if (cursorY + 80 > pageH - margin) { pdf.addPage(); cursorY = margin; }
      pdf.setFontSize(13);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(30, 41, 59);
      pdf.text('Progresso dos Planos de Ação', margin, cursorY);
      cursorY += 6;

      pdf.setFontSize(8);
      pdf.setFillColor(241, 245, 249);
      pdf.rect(margin, cursorY, usableW, 6, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(71, 85, 105);
      pdf.text('Setor', margin + 2, cursorY + 4);
      pdf.text('Progresso', margin + usableW * 0.5 + 2, cursorY + 4);
      pdf.text('Concluídas', margin + usableW * 0.75 + 2, cursorY + 4);
      cursorY += 6;

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(30, 41, 59);
      data.progresso_planos.forEach((p, i) => {
        if (cursorY + 6 > pageH - margin) { pdf.addPage(); cursorY = margin; }
        if (i % 2 === 0) {
          pdf.setFillColor(248, 250, 252);
          pdf.rect(margin, cursorY, usableW, 6, 'F');
        }
        pdf.text(p.setor, margin + 2, cursorY + 4);
        // Progress bar
        const barX = margin + usableW * 0.5 + 2;
        const barW = usableW * 0.2;
        pdf.setFillColor(226, 232, 240);
        pdf.roundedRect(barX, cursorY + 1, barW, 4, 1, 1, 'F');
        const progColor = p.progresso >= 80 ? [5, 150, 105] : p.progresso >= 50 ? [217, 119, 6] : [220, 38, 38];
        pdf.setFillColor(progColor[0], progColor[1], progColor[2]);
        pdf.roundedRect(barX, cursorY + 1, barW * (p.progresso / 100), 4, 1, 1, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(progColor[0], progColor[1], progColor[2]);
        pdf.text(`${p.progresso}%`, barX + barW + 2, cursorY + 4);
        pdf.setTextColor(30, 41, 59);
        pdf.setFont('helvetica', 'normal');
        pdf.text(`${p.concluidas}/${p.total}`, margin + usableW * 0.75 + 2, cursorY + 4);
        cursorY += 6;
      });
      cursorY += 6;

      // ---- RANKING ----
      if (cursorY + 55 > pageH - margin) { pdf.addPage(); cursorY = margin; }
      pdf.setFontSize(13);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(30, 41, 59);
      pdf.text('Ranking de Setores', margin, cursorY);
      cursorY += 7;

      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(5, 150, 105);
      pdf.text('MELHORES DESEMPENHOS', margin, cursorY);
      cursorY += 5;
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(30, 41, 59);
      data.ranking.filter(r => r.posicao <= 3).forEach(r => {
        pdf.text(`${r.posicao}. ${r.setor} (score: ${r.score}) — ${r.destaque}`, margin + 2, cursorY + 3);
        cursorY += 5;
      });
      cursorY += 3;
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(220, 38, 38);
      pdf.text('SETORES QUE PRECISAM DE ATENÇÃO', margin, cursorY);
      cursorY += 5;
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(30, 41, 59);
      data.ranking.filter(r => r.posicao > 3).forEach(r => {
        pdf.text(`${r.posicao}. ${r.setor} (score: ${r.score}) — ${r.destaque}`, margin + 2, cursorY + 3);
        cursorY += 5;
      });
      cursorY += 6;

      // ---- DIMENSÕES CRÍTICAS ----
      if (cursorY + 45 > pageH - margin) { pdf.addPage(); cursorY = margin; }
      pdf.setFontSize(13);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(30, 41, 59);
      pdf.text('Dimensões Críticas Recorrentes', margin, cursorY);
      cursorY += 7;

      pdf.setFontSize(8);
      data.dimensoes_criticas.forEach((d, i) => {
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(30, 41, 59);
        pdf.text(`${d.dimensao}`, margin + 2, cursorY + 3);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`${d.ocorrencias}/10 setores (${d.percentual}%)`, margin + usableW * 0.55, cursorY + 3);
        // bar
        const barX = margin + usableW * 0.78;
        const barW = usableW * 0.2;
        pdf.setFillColor(226, 232, 240);
        pdf.roundedRect(barX, cursorY + 0.5, barW, 4, 1, 1, 'F');
        const dimColor = d.percentual >= 60 ? [220, 38, 38] : d.percentual >= 40 ? [217, 119, 6] : [37, 99, 235];
        pdf.setFillColor(dimColor[0], dimColor[1], dimColor[2]);
        pdf.roundedRect(barX, cursorY + 0.5, barW * (d.percentual / 100), 4, 1, 1, 'F');
        cursorY += 6;
      });

      // ---- FOOTER (every page) ----
      const totalPages = pdf.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFillColor(241, 245, 249);
        pdf.rect(0, pageH - 10, pageW, 10, 'F');
        pdf.setFontSize(7);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(148, 163, 184);
        pdf.text('Gerado pela Plataforma NR-1 Social — Documento confidencial', margin, pageH - 4);
        pdf.text(`Página ${i}/${totalPages}`, pageW - margin - 20, pageH - 4);
      }

      pdf.save(`Relatorio_Executivo_LAR_${new Date().toISOString().slice(0,10)}.pdf`);
      toast.success('PDF gerado com sucesso!');
    } catch (err) {
      console.error('PDF export error:', err);
      toast.error('Erro ao gerar PDF');
    }
    setExporting(false);
  }, [data]);

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-slate-50">
        <EmpresaSidebar />
        <div className="pl-64 flex items-center justify-center min-h-screen">
          <RefreshCw className="h-8 w-8 text-teal-500 animate-spin" />
        </div>
      </div>
    );
  }

  const { kpis, evolucao_risco, risco_por_setor, progresso_planos, ranking, dimensoes_criticas, atividades } = data;

  const riskDistribution = [
    { name: 'Baixo', value: risco_por_setor.filter(r => r.nivel === 'baixo').length, color: '#059669' },
    { name: 'Médio', value: risco_por_setor.filter(r => r.nivel === 'medio').length, color: '#d97706' },
    { name: 'Alto', value: risco_por_setor.filter(r => r.nivel === 'alto').length, color: '#dc2626' },
  ];

  const progressoGeral = Math.round((kpis.planos_acao_concluidos / kpis.planos_acao_total) * 100);

  return (
    <div className="min-h-screen bg-slate-50" data-testid="dashboard-executivo-page">
      <EmpresaSidebar />
      <div className="pl-64">
        <div className="max-w-[1400px] mx-auto px-6 py-6" ref={contentRef}>
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <LayoutDashboard className="h-7 w-7 text-sky-600" />
                Dashboard Executivo
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Visão consolidada em tempo real - LAR Cooperativa
                <span className="text-xs text-slate-400 ml-2">
                  Atualizado: {new Date(data.atualizado_em).toLocaleString('pt-BR')}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={exportarPDF} disabled={exporting} className="border-sky-200 text-sky-700 hover:bg-sky-50" data-testid="exportar-pdf">
                {exporting ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                {exporting ? 'Gerando...' : 'Exportar PDF'}
              </Button>
              <Button variant="outline" size="sm" onClick={fetchData} disabled={loading} data-testid="refresh-executivo">
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Atualizar
              </Button>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
            <KpiCard title="Colaboradores" value={kpis.total_colaboradores} icon={Users} color="blue" />
            <KpiCard title="Participação" value={`${kpis.taxa_participacao}%`} subtitle="Última campanha" icon={Target} color="teal" trend={14.4} trendLabel="vs Set/25" />
            <KpiCard title="Risco Geral" value={kpis.indice_risco_geral} subtitle="Score médio" icon={Shield} color="amber" trend={-13} trendLabel="redução" />
            <KpiCard title="Planos Concluídos" value={`${kpis.planos_acao_concluidos}/${kpis.planos_acao_total}`} subtitle={`${progressoGeral}% completo`} icon={CheckCircle2} color="green" />
            <KpiCard title="Gestores Treinados" value={`${kpis.treinamentos_concluidos}/${kpis.treinamentos_total}`} subtitle={`${Math.round((kpis.treinamentos_concluidos/kpis.treinamentos_total)*100)}%`} icon={GraduationCap} color="purple" />
          </div>

          {/* Row 1: Evolução + Distribuição de Risco */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4" data-pdf="charts-row1">
            <Card className="border-0 shadow-sm lg:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-slate-700">Evolução por Campanha</CardTitle>
                <CardDescription>Risco médio, participação e setores de alto risco</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={evolucao_risco}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="periodo" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="participacao" name="Participação (%)" stroke="#0d9488" strokeWidth={3} dot={{ r: 5, fill: '#0d9488' }} />
                    <Line type="monotone" dataKey="risco_medio" name="Risco Médio" stroke="#dc2626" strokeWidth={3} dot={{ r: 5, fill: '#dc2626' }} />
                    <Line type="monotone" dataKey="setores_alto" name="Setores Alto Risco" stroke="#d97706" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-slate-700">Distribuição de Risco</CardTitle>
                <CardDescription>Setores por nível</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center">
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={riskDistribution} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                      {riskDistribution.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex gap-4 mt-2">
                  {riskDistribution.map((r, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-xs">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                      <span className="text-slate-600">{r.name}: <strong>{r.value}</strong></span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Row 2: Mapa de Risco + Progresso Planos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-slate-700">Mapa de Risco por Setor</CardTitle>
                <CardDescription>Índice atual com variação vs campanha anterior</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-slate-50">
                  {risco_por_setor.map((s, i) => (
                    <RiskBar key={i} setor={s.setor} risco={s.risco} nivel={s.nivel} variacao={s.variacao} />
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-slate-700">Progresso dos Planos de Ação</CardTitle>
                <CardDescription>Percentual de conclusão por setor</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {progresso_planos.map((p, i) => (
                    <div key={i} className="flex items-center gap-3" data-testid={`progresso-${i}`}>
                      <div className="w-36 text-xs text-slate-600 font-medium truncate" title={p.setor}>{p.setor}</div>
                      <div className="flex-1">
                        <Progress value={p.progresso} className="h-3" />
                      </div>
                      <div className="w-16 text-right">
                        <span className={`text-xs font-bold ${p.progresso >= 80 ? 'text-green-600' : p.progresso >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                          {p.progresso}%
                        </span>
                        <span className="text-[10px] text-slate-400 block">{p.concluidas}/{p.total}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Row 3: Ranking + Dimensões + Atividades */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-slate-700 flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-500" /> Ranking de Setores
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-green-600 font-semibold mb-2 uppercase tracking-wide">Melhores</p>
                <div className="space-y-2 mb-4">
                  {ranking.filter(r => r.posicao <= 3).map((r, i) => (
                    <RankingItem key={i} {...r} isTop={true} />
                  ))}
                </div>
                <p className="text-xs text-red-600 font-semibold mb-2 uppercase tracking-wide">Atenção</p>
                <div className="space-y-2">
                  {ranking.filter(r => r.posicao > 3).map((r, i) => (
                    <RankingItem key={i} {...r} isTop={false} />
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-slate-700">Dimensões Críticas Recorrentes</CardTitle>
                <CardDescription>Fatores de risco que mais aparecem</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {dimensoes_criticas.map((d, i) => (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-slate-700">{d.dimensao}</span>
                        <span className="text-xs text-slate-500">{d.ocorrencias}/10 setores</span>
                      </div>
                      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            width: `${d.percentual}%`,
                            backgroundColor: d.percentual >= 60 ? '#dc2626' : d.percentual >= 40 ? '#d97706' : '#2563eb'
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-slate-700 flex items-center gap-2">
                  <Activity className="h-4 w-4 text-teal-500" /> Atividades Recentes
                </CardTitle>
              </CardHeader>
              <CardContent>
                {atividades.map((a, i) => (
                  <ActivityItem key={i} tipo={a.tipo} descricao={a.descricao} data={a.data} />
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

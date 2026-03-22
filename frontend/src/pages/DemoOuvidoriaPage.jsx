import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, MessageSquare, Shield, AlertTriangle, Clock, 
  CheckCircle2, Eye, EyeOff, FileText, Filter, Search,
  Calendar, User, Building2, Tag, ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// Dados fictícios de denúncias
const DEMO_REPORTS = [
  { 
    id: 'DEN-2026-001', 
    type: 'Assédio Moral', 
    status: 'investigating',
    date: '10/02/2026',
    sector: 'Produção',
    priority: 'high',
    anonymous: true,
    excerpt: 'Relato de comportamento inadequado por parte de supervisor...'
  },
  { 
    id: 'DEN-2026-002', 
    type: 'Discriminação', 
    status: 'pending',
    date: '08/02/2026',
    sector: 'Comercial',
    priority: 'medium',
    anonymous: true,
    excerpt: 'Tratamento diferenciado entre colaboradores...'
  },
  { 
    id: 'DEN-2026-003', 
    type: 'Segurança do Trabalho', 
    status: 'resolved',
    date: '01/02/2026',
    sector: 'Manutenção',
    priority: 'high',
    anonymous: false,
    excerpt: 'EPIs não fornecidos adequadamente para atividade de risco...'
  },
  { 
    id: 'DEN-2025-089', 
    type: 'Assédio Moral', 
    status: 'resolved',
    date: '20/01/2026',
    sector: 'RH',
    priority: 'medium',
    anonymous: true,
    excerpt: 'Pressão excessiva e cobrança fora do horário...'
  },
];

const STATS = [
  { label: 'Total de Denúncias', value: 12, icon: MessageSquare, color: 'rose' },
  { label: 'Em Investigação', value: 3, icon: Search, color: 'amber' },
  { label: 'Resolvidas', value: 8, icon: CheckCircle2, color: 'green' },
  { label: 'Tempo Médio', value: '7 dias', icon: Clock, color: 'blue' },
];

export default function DemoOuvidoriaPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('todas');
  const [searchTerm, setSearchTerm] = useState('');

  const getStatusBadge = (status) => {
    switch (status) {
      case 'investigating': return <span className="px-2 py-1 text-xs font-bold bg-amber-500/20 text-amber-400 rounded">EM INVESTIGAÇÃO</span>;
      case 'pending': return <span className="px-2 py-1 text-xs font-bold bg-blue-500/20 text-blue-400 rounded">PENDENTE</span>;
      case 'resolved': return <span className="px-2 py-1 text-xs font-bold bg-green-500/20 text-green-400 rounded">RESOLVIDO</span>;
      default: return <span className="px-2 py-1 text-xs bg-slate-700 text-slate-400 rounded">-</span>;
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'high': return <span className="px-2 py-1 text-xs font-bold bg-red-500/20 text-red-400 rounded">URGENTE</span>;
      case 'medium': return <span className="px-2 py-1 text-xs font-bold bg-amber-500/20 text-amber-400 rounded">MÉDIA</span>;
      default: return <span className="px-2 py-1 text-xs bg-slate-700 text-slate-400 rounded">BAIXA</span>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigate('/credenciais-teste')}
                className="text-slate-400 hover:text-white"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-rose-400" />
                <span className="text-white font-semibold">Demonstração - Painel Ouvidoria</span>
              </div>
            </div>
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-full px-3 py-1">
              <span className="text-rose-400 text-sm">Modo Demonstração</span>
            </div>
          </div>
        </div>
      </header>

      {/* Stats */}
      <div className="bg-slate-800/50 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {STATS.map((stat, idx) => (
              <div key={idx} className={`bg-${stat.color}-500/10 border border-${stat.color}-500/30 rounded-xl p-4`}>
                <stat.icon className={`w-8 h-8 text-${stat.color}-400 mb-2`} />
                <p className="text-2xl font-bold text-white">{stat.value}</p>
                <p className="text-slate-400 text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="flex gap-2">
            {['todas', 'pendentes', 'investigando', 'resolvidas'].map((tab) => (
              <Button
                key={tab}
                variant={activeTab === tab ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveTab(tab)}
                className={activeTab === tab ? 'bg-rose-600 hover:bg-rose-700' : 'border-slate-700 text-slate-300'}
              >
                {tab === 'todas' && 'Todas'}
                {tab === 'pendentes' && 'Pendentes'}
                {tab === 'investigando' && 'Investigando'}
                {tab === 'resolvidas' && 'Resolvidas'}
              </Button>
            ))}
          </div>
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input 
                placeholder="Buscar por ID ou palavra-chave..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-slate-800 border-slate-700 text-white"
              />
            </div>
          </div>
        </div>

        {/* Reports List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white mb-4">Denúncias Recebidas</h2>
          {DEMO_REPORTS.map((report, idx) => (
            <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-rose-500/50 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    report.priority === 'high' ? 'bg-red-500/20' : 'bg-slate-700'
                  }`}>
                    <AlertTriangle className={`w-5 h-5 ${report.priority === 'high' ? 'text-red-400' : 'text-slate-400'}`} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-semibold">{report.id}</span>
                      {report.anonymous && (
                        <span className="px-2 py-0.5 text-xs bg-slate-700 text-slate-400 rounded flex items-center gap-1">
                          <EyeOff className="w-3 h-3" /> Anônimo
                        </span>
                      )}
                    </div>
                    <p className="text-slate-400 text-sm">{report.type} • {report.sector}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {getPriorityBadge(report.priority)}
                  {getStatusBadge(report.status)}
                </div>
              </div>
              <p className="text-slate-300 text-sm mb-3">{report.excerpt}</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {report.date}</span>
                </div>
                <Button variant="ghost" size="sm" className="text-rose-400">
                  Ver Detalhes
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Confidentiality Notice */}
        <div className="mt-8 bg-rose-500/10 border border-rose-500/30 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <Shield className="w-8 h-8 text-rose-400 flex-shrink-0" />
            <div>
              <h3 className="text-white font-semibold mb-2">Confidencialidade Garantida</h3>
              <p className="text-rose-200/70 text-sm">
                Todas as denúncias são tratadas com sigilo absoluto. A identidade dos denunciantes 
                anônimos é protegida por criptografia e nunca é revelada à empresa.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

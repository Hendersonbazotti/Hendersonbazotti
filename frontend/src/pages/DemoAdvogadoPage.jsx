import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Scale, FileText, Building2, AlertTriangle, 
  CheckCircle2, Clock, Download, Eye, Calendar, Shield,
  Gavel, BookOpen, Briefcase, ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';

// Dados fictícios de empresas clientes
const DEMO_CLIENTS = [
  { 
    name: 'Indústria ABC Ltda', 
    cnpj: '12.345.678/0001-99',
    status: 'compliant',
    lastAudit: '10/02/2026',
    riskLevel: 'low',
    documents: 12
  },
  { 
    name: 'Comércio XYZ S.A.', 
    cnpj: '98.765.432/0001-11',
    status: 'pending',
    lastAudit: '05/01/2026',
    riskLevel: 'medium',
    documents: 8
  },
  { 
    name: 'Transportadora Norte', 
    cnpj: '55.666.777/0001-22',
    status: 'alert',
    lastAudit: '20/12/2025',
    riskLevel: 'high',
    documents: 15
  },
];

const DOCUMENTS = [
  { title: 'Relatório NR-1 Consolidado', type: 'PDF', date: '10/02/2026', client: 'Indústria ABC Ltda' },
  { title: 'Plano de Ação Psicossocial', type: 'PDF', date: '08/02/2026', client: 'Indústria ABC Ltda' },
  { title: 'Ata de Reunião CIPA', type: 'PDF', date: '05/02/2026', client: 'Comércio XYZ S.A.' },
  { title: 'Dossiê de Evidências', type: 'ZIP', date: '01/02/2026', client: 'Transportadora Norte' },
];

const STATS = [
  { label: 'Empresas Clientes', value: 8, icon: Building2, color: 'purple' },
  { label: 'Documentos', value: 156, icon: FileText, color: 'blue' },
  { label: 'Compliance OK', value: 5, icon: CheckCircle2, color: 'green' },
  { label: 'Alertas', value: 2, icon: AlertTriangle, color: 'amber' },
];

export default function DemoAdvogadoPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('clientes');

  const getStatusBadge = (status) => {
    switch (status) {
      case 'compliant': return <span className="px-2 py-1 text-xs font-bold bg-green-500/20 text-green-400 rounded">CONFORME</span>;
      case 'pending': return <span className="px-2 py-1 text-xs font-bold bg-amber-500/20 text-amber-400 rounded">PENDENTE</span>;
      case 'alert': return <span className="px-2 py-1 text-xs font-bold bg-red-500/20 text-red-400 rounded">ALERTA</span>;
      default: return <span className="px-2 py-1 text-xs bg-slate-700 text-slate-400 rounded">-</span>;
    }
  };

  const getRiskBadge = (risk) => {
    switch (risk) {
      case 'high': return <span className="px-2 py-1 text-xs font-bold bg-red-500/20 text-red-400 rounded">ALTO</span>;
      case 'medium': return <span className="px-2 py-1 text-xs font-bold bg-amber-500/20 text-amber-400 rounded">MÉDIO</span>;
      default: return <span className="px-2 py-1 text-xs font-bold bg-green-500/20 text-green-400 rounded">BAIXO</span>;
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
                <Scale className="w-5 h-5 text-purple-400" />
                <span className="text-white font-semibold">Demonstração - Painel Advogado</span>
              </div>
            </div>
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-full px-3 py-1">
              <span className="text-purple-400 text-sm">Modo Demonstração</span>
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

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex gap-2 mb-6">
          {['clientes', 'documentos', 'jurisprudencia'].map((tab) => (
            <Button
              key={tab}
              variant={activeTab === tab ? 'default' : 'outline'}
              onClick={() => setActiveTab(tab)}
              className={activeTab === tab ? 'bg-purple-600 hover:bg-purple-700' : 'border-slate-700 text-slate-300'}
            >
              {tab === 'clientes' && <Building2 className="w-4 h-4 mr-2" />}
              {tab === 'documentos' && <FileText className="w-4 h-4 mr-2" />}
              {tab === 'jurisprudencia' && <BookOpen className="w-4 h-4 mr-2" />}
              {tab === 'clientes' && 'Empresas Clientes'}
              {tab === 'documentos' && 'Documentos'}
              {tab === 'jurisprudencia' && 'Jurisprudência'}
            </Button>
          ))}
        </div>

        {/* Clientes Tab */}
        {activeTab === 'clientes' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white mb-4">Empresas sob Assessoria</h2>
            {DEMO_CLIENTS.map((client, idx) => (
              <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-purple-500/50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                      <Building2 className="w-6 h-6 text-purple-400" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">{client.name}</h3>
                      <p className="text-slate-400 text-sm">CNPJ: {client.cnpj}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-slate-500 text-xs">Última Auditoria</p>
                      <p className="text-slate-300 text-sm">{client.lastAudit}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-slate-500 text-xs">Risco</p>
                      {getRiskBadge(client.riskLevel)}
                    </div>
                    {getStatusBadge(client.status)}
                    <Button variant="outline" size="sm" className="border-purple-500/50 text-purple-400">
                      <Eye className="w-4 h-4 mr-1" />
                      Ver
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Documentos Tab */}
        {activeTab === 'documentos' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white mb-4">Documentos Recentes</h2>
            {DOCUMENTS.map((doc, idx) => (
              <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-purple-500/50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                      <FileText className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <h3 className="text-white font-medium">{doc.title}</h3>
                      <p className="text-slate-400 text-sm">{doc.client} • {doc.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-1 text-xs bg-slate-700 text-slate-400 rounded">{doc.type}</span>
                    <Button variant="ghost" size="sm" className="text-purple-400">
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Jurisprudência Tab */}
        {activeTab === 'jurisprudencia' && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-white mb-4">Base de Conhecimento NR-1</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { title: 'Súmulas TST sobre Assédio', desc: 'Compilado atualizado', icon: Gavel },
                { title: 'Decisões TRT - Riscos Psicossociais', desc: 'Últimos 2 anos', icon: BookOpen },
                { title: 'Pareceres MTE', desc: 'Interpretações oficiais', icon: Briefcase },
                { title: 'Modelos de Defesa', desc: 'Templates jurídicos', icon: Shield },
              ].map((item, idx) => (
                <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-purple-500/50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                      <item.icon className="w-6 h-6 text-purple-400" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-white font-semibold">{item.title}</h3>
                      <p className="text-slate-400 text-sm">{item.desc}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-500" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Legal Notice */}
        <div className="mt-8 bg-purple-500/10 border border-purple-500/30 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <Scale className="w-8 h-8 text-purple-400 flex-shrink-0" />
            <div>
              <h3 className="text-white font-semibold mb-2">Documentação para Defesa Trabalhista</h3>
              <p className="text-purple-200/70 text-sm">
                Todos os relatórios, atas e evidências gerados pelo sistema são armazenados com 
                validade jurídica e podem ser utilizados como prova em processos trabalhistas 
                relacionados a riscos psicossociais e NR-1.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, UserCog, Building2, Users, FileText, 
  TrendingUp, CheckCircle2, AlertTriangle, BarChart3,
  Calendar, Phone, Mail, MapPin, Clock, PieChart
} from 'lucide-react';
import { Button } from '@/components/ui/button';

// Dados fictícios de clientes do escritório
const DEMO_CLIENTS = [
  { name: 'Indústria ABC Ltda', employees: 85, status: 'active', risk: 'medium', lastCampaign: '10/02/2026' },
  { name: 'Comércio XYZ S.A.', employees: 45, status: 'active', risk: 'low', lastCampaign: '05/02/2026' },
  { name: 'Transportadora Norte', employees: 120, status: 'active', risk: 'high', lastCampaign: '01/02/2026' },
  { name: 'Supermercado Central', employees: 200, status: 'pending', risk: 'none', lastCampaign: '-' },
  { name: 'Farmácia Popular', employees: 32, status: 'active', risk: 'low', lastCampaign: '08/02/2026' },
  { name: 'Hotel Panorama', employees: 65, status: 'active', risk: 'medium', lastCampaign: '12/02/2026' },
];

const STATS = [
  { label: 'Clientes Ativos', value: 6, icon: Building2, color: 'teal' },
  { label: 'Total Funcionários', value: 547, icon: Users, color: 'blue' },
  { label: 'Campanhas este mês', value: 5, icon: FileText, color: 'purple' },
  { label: 'Comissão Mensal', value: 'R$ 2.847', icon: TrendingUp, color: 'green' },
];

export default function DemoContabilidadePage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('clientes');

  const getRiskBadge = (risk) => {
    switch (risk) {
      case 'high': return <span className="px-2 py-1 text-xs font-bold bg-red-500/20 text-red-400 rounded">ALTO</span>;
      case 'medium': return <span className="px-2 py-1 text-xs font-bold bg-amber-500/20 text-amber-400 rounded">MÉDIO</span>;
      case 'low': return <span className="px-2 py-1 text-xs font-bold bg-green-500/20 text-green-400 rounded">BAIXO</span>;
      default: return <span className="px-2 py-1 text-xs bg-slate-700 text-slate-400 rounded">-</span>;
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
                <UserCog className="w-5 h-5 text-amber-400" />
                <span className="text-white font-semibold">Demonstração - Painel Parceiro</span>
              </div>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-full px-3 py-1">
              <span className="text-amber-400 text-sm">Modo Demonstração</span>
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
          {['clientes', 'comissoes', 'relatorios'].map((tab) => (
            <Button
              key={tab}
              variant={activeTab === tab ? 'default' : 'outline'}
              onClick={() => setActiveTab(tab)}
              className={activeTab === tab ? 'bg-amber-600 hover:bg-amber-700' : 'border-slate-700 text-slate-300'}
            >
              {tab === 'clientes' && 'Meus Clientes'}
              {tab === 'comissoes' && 'Comissões'}
              {tab === 'relatorios' && 'Relatórios'}
            </Button>
          ))}
        </div>

        {/* Content */}
        {activeTab === 'clientes' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white mb-4">Clientes do Escritório</h2>
            <div className="grid gap-4">
              {DEMO_CLIENTS.map((client, idx) => (
                <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-amber-500/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-amber-500/20 rounded-lg flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-amber-400" />
                      </div>
                      <div>
                        <h3 className="text-white font-semibold">{client.name}</h3>
                        <p className="text-slate-400 text-sm">{client.employees} funcionários</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-slate-500 text-xs">Última Campanha</p>
                        <p className="text-slate-300 text-sm">{client.lastCampaign}</p>
                      </div>
                      {getRiskBadge(client.risk)}
                      <Button variant="outline" size="sm" className="border-amber-500/50 text-amber-400">
                        Ver Detalhes
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'comissoes' && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-white mb-4">Histórico de Comissões</h2>
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <div className="grid grid-cols-3 gap-6 mb-6">
                <div className="text-center p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
                  <p className="text-3xl font-bold text-green-400">R$ 8.541</p>
                  <p className="text-slate-400 text-sm">Total Recebido</p>
                </div>
                <div className="text-center p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
                  <p className="text-3xl font-bold text-amber-400">R$ 2.847</p>
                  <p className="text-slate-400 text-sm">Este Mês</p>
                </div>
                <div className="text-center p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
                  <p className="text-3xl font-bold text-blue-400">R$ 1.420</p>
                  <p className="text-slate-400 text-sm">Pendente</p>
                </div>
              </div>
              <div className="space-y-3">
                {[
                  { month: 'Fevereiro 2026', value: 'R$ 2.847', status: 'pendente' },
                  { month: 'Janeiro 2026', value: 'R$ 2.894', status: 'pago' },
                  { month: 'Dezembro 2025', value: 'R$ 2.800', status: 'pago' },
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                    <span className="text-white">{item.month}</span>
                    <span className="text-amber-400 font-semibold">{item.value}</span>
                    <span className={`px-2 py-1 text-xs rounded ${item.status === 'pago' ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400'}`}>
                      {item.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'relatorios' && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-white mb-4">Relatórios Disponíveis</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { title: 'Relatório Consolidado NR-1', desc: 'Todos os clientes', icon: FileText },
                { title: 'Análise de Riscos', desc: 'Visão geral dos riscos', icon: AlertTriangle },
                { title: 'Histórico de Campanhas', desc: 'Últimos 12 meses', icon: Calendar },
                { title: 'Performance de Clientes', desc: 'Adesão e resultados', icon: BarChart3 },
              ].map((report, idx) => (
                <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-amber-500/50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber-500/20 rounded-lg flex items-center justify-center">
                      <report.icon className="w-6 h-6 text-amber-400" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">{report.title}</h3>
                      <p className="text-slate-400 text-sm">{report.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

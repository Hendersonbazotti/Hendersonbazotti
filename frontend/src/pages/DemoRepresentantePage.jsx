import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Users, Building2, TrendingUp, FileText, 
  CheckCircle2, Clock, DollarSign, Target, Award,
  Phone, Mail, Calendar, PlusCircle, ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';

// Dados fictícios de indicações
const DEMO_LEADS = [
  { company: 'Metalúrgica Sol', contact: 'João Silva', phone: '(49) 99999-1234', status: 'converted', employees: 75, date: '10/01/2026' },
  { company: 'Confecções Maria', contact: 'Maria Santos', phone: '(49) 99999-5678', status: 'negotiating', employees: 45, date: '25/01/2026' },
  { company: 'Auto Peças Norte', contact: 'Carlos Souza', phone: '(49) 99999-9012', status: 'contacted', employees: 30, date: '01/02/2026' },
  { company: 'Restaurante Sabor', contact: 'Ana Lima', phone: '(49) 99999-3456', status: 'new', employees: 25, date: '10/02/2026' },
  { company: 'Padaria Central', contact: 'Pedro Costa', phone: '(49) 99999-7890', status: 'new', employees: 18, date: '12/02/2026' },
];

const STATS = [
  { label: 'Indicações', value: 12, icon: Target, color: 'blue' },
  { label: 'Convertidas', value: 5, icon: CheckCircle2, color: 'green' },
  { label: 'Em Negociação', value: 3, icon: Clock, color: 'amber' },
  { label: 'Comissão Total', value: 'R$ 4.250', icon: DollarSign, color: 'teal' },
];

export default function DemoRepresentantePage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('indicacoes');

  const getStatusBadge = (status) => {
    switch (status) {
      case 'converted': return <span className="px-2 py-1 text-xs font-bold bg-green-500/20 text-green-400 rounded">CONVERTIDO</span>;
      case 'negotiating': return <span className="px-2 py-1 text-xs font-bold bg-amber-500/20 text-amber-400 rounded">NEGOCIANDO</span>;
      case 'contacted': return <span className="px-2 py-1 text-xs font-bold bg-blue-500/20 text-blue-400 rounded">CONTATADO</span>;
      default: return <span className="px-2 py-1 text-xs bg-slate-700 text-slate-400 rounded">NOVO</span>;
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
                <Users className="w-5 h-5 text-blue-400" />
                <span className="text-white font-semibold">Demonstração - Painel Representante</span>
              </div>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-full px-3 py-1">
              <span className="text-blue-400 text-sm">Modo Demonstração</span>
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
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-2">
            {['indicacoes', 'comissoes', 'materiais'].map((tab) => (
              <Button
                key={tab}
                variant={activeTab === tab ? 'default' : 'outline'}
                onClick={() => setActiveTab(tab)}
                className={activeTab === tab ? 'bg-blue-600 hover:bg-blue-700' : 'border-slate-700 text-slate-300'}
              >
                {tab === 'indicacoes' && 'Minhas Indicações'}
                {tab === 'comissoes' && 'Comissões'}
                {tab === 'materiais' && 'Materiais'}
              </Button>
            ))}
          </div>
          <Button className="bg-blue-600 hover:bg-blue-700">
            <PlusCircle className="w-4 h-4 mr-2" />
            Nova Indicação
          </Button>
        </div>

        {activeTab === 'indicacoes' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white mb-4">Indicações Recentes</h2>
            <div className="grid gap-4">
              {DEMO_LEADS.map((lead, idx) => (
                <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-blue-500/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-blue-400" />
                      </div>
                      <div>
                        <h3 className="text-white font-semibold">{lead.company}</h3>
                        <p className="text-slate-400 text-sm">{lead.contact} • {lead.employees} funcionários</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-slate-500 text-xs">Indicado em</p>
                        <p className="text-slate-300 text-sm">{lead.date}</p>
                      </div>
                      {getStatusBadge(lead.status)}
                      <Button variant="ghost" size="sm" className="text-blue-400">
                        <ChevronRight className="w-4 h-4" />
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
            <h2 className="text-xl font-semibold text-white mb-4">Extrato de Comissões</h2>
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <div className="grid grid-cols-3 gap-6 mb-6">
                <div className="text-center p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
                  <p className="text-3xl font-bold text-green-400">R$ 4.250</p>
                  <p className="text-slate-400 text-sm">Total Recebido</p>
                </div>
                <div className="text-center p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
                  <p className="text-3xl font-bold text-blue-400">R$ 850</p>
                  <p className="text-slate-400 text-sm">Este Mês</p>
                </div>
                <div className="text-center p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
                  <p className="text-3xl font-bold text-amber-400">R$ 1.700</p>
                  <p className="text-slate-400 text-sm">Pendente</p>
                </div>
              </div>
              <div className="space-y-3">
                {[
                  { desc: 'Metalúrgica Sol - Ativação', value: 'R$ 850', date: '10/01/2026', status: 'pago' },
                  { desc: 'Confecções Maria - Ativação', value: 'R$ 850', date: '25/01/2026', status: 'pendente' },
                  { desc: 'Metalúrgica Sol - Mensalidade Jan', value: 'R$ 250', date: '01/02/2026', status: 'pago' },
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                    <div>
                      <span className="text-white">{item.desc}</span>
                      <p className="text-slate-500 text-xs">{item.date}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-blue-400 font-semibold">{item.value}</span>
                      <span className={`px-2 py-1 text-xs rounded ${item.status === 'pago' ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400'}`}>
                        {item.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'materiais' && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-white mb-4">Kit de Materiais de Vendas</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { title: 'Apresentação Comercial', desc: 'PDF para reuniões', icon: FileText },
                { title: 'Vídeo Demonstrativo', desc: '3 minutos', icon: Award },
                { title: 'Folder Digital', desc: 'Envio por WhatsApp', icon: Phone },
                { title: 'Cases de Sucesso', desc: 'Depoimentos de clientes', icon: Target },
              ].map((material, idx) => (
                <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-blue-500/50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                      <material.icon className="w-6 h-6 text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-white font-semibold">{material.title}</h3>
                      <p className="text-slate-400 text-sm">{material.desc}</p>
                    </div>
                    <Button variant="outline" size="sm" className="border-blue-500/50 text-blue-400">
                      Baixar
                    </Button>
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

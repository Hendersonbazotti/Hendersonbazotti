import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, User, Heart, Phone, Calendar, FileText, 
  CheckCircle2, Clock, Video, MessageSquare, Shield,
  Award, Users, Stethoscope, Brain, Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';

// Dados fictícios do colaborador
const COLABORADOR = {
  nome: 'João da Silva',
  empresa: 'Teste Empresa',
  cargo: 'Analista de Produção',
  setor: 'Produção',
  cidade: 'Chapecó - SC',
};

const TELEMEDICINA_SERVICES = [
  { title: 'Clínico Geral', desc: 'Consulta online 24h', icon: Stethoscope, available: true },
  { title: 'Psicólogo', desc: '2 sessões/mês incluídas', icon: Brain, available: true },
  { title: 'Nutricionista', desc: 'Orientação alimentar', icon: Activity, available: true },
  { title: 'Orientação Médica', desc: 'Tira-dúvidas rápido', icon: MessageSquare, available: true },
];

const APPOINTMENTS = [
  { type: 'Psicólogo', date: '15/02/2026', time: '14:00', status: 'scheduled' },
  { type: 'Clínico Geral', date: '10/02/2026', time: '10:30', status: 'completed' },
  { type: 'Psicólogo', date: '01/02/2026', time: '15:00', status: 'completed' },
];

export default function DemoColaboradorPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('telemedicina');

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
                <User className="w-5 h-5 text-emerald-400" />
                <span className="text-white font-semibold">Portal do Colaborador</span>
              </div>
            </div>
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-full px-3 py-1">
              <span className="text-emerald-400 text-sm">Modo Demonstração</span>
            </div>
          </div>
        </div>
      </header>

      {/* Profile Banner */}
      <div className="bg-gradient-to-r from-emerald-600/20 to-teal-600/20 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-emerald-500/30 rounded-full flex items-center justify-center">
              <User className="w-8 h-8 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">{COLABORADOR.nome}</h1>
              <p className="text-emerald-300">{COLABORADOR.cargo} • {COLABORADOR.setor}</p>
              <p className="text-slate-400 text-sm">{COLABORADOR.empresa} • {COLABORADOR.cidade}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {['telemedicina', 'campanhas', 'certificados', 'familiares'].map((tab) => (
            <Button
              key={tab}
              variant={activeTab === tab ? 'default' : 'outline'}
              onClick={() => setActiveTab(tab)}
              className={activeTab === tab ? 'bg-emerald-600 hover:bg-emerald-700' : 'border-slate-700 text-slate-300'}
            >
              {tab === 'telemedicina' && <Heart className="w-4 h-4 mr-2" />}
              {tab === 'campanhas' && <FileText className="w-4 h-4 mr-2" />}
              {tab === 'certificados' && <Award className="w-4 h-4 mr-2" />}
              {tab === 'familiares' && <Users className="w-4 h-4 mr-2" />}
              {tab === 'telemedicina' && 'Telemedicina'}
              {tab === 'campanhas' && 'Campanhas'}
              {tab === 'certificados' && 'Certificados'}
              {tab === 'familiares' && 'Familiares'}
            </Button>
          ))}
        </div>

        {/* Telemedicina Tab */}
        {activeTab === 'telemedicina' && (
          <div className="space-y-6">
            {/* Services */}
            <div>
              <h2 className="text-xl font-semibold text-white mb-4">Serviços Disponíveis 24h</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {TELEMEDICINA_SERVICES.map((service, idx) => (
                  <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-emerald-500/50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                        <service.icon className="w-6 h-6 text-emerald-400" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-white font-semibold">{service.title}</h3>
                        <p className="text-slate-400 text-sm">{service.desc}</p>
                      </div>
                      <Button className="bg-emerald-600 hover:bg-emerald-700">
                        <Video className="w-4 h-4 mr-2" />
                        Agendar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Appointments */}
            <div>
              <h2 className="text-xl font-semibold text-white mb-4">Minhas Consultas</h2>
              <div className="space-y-3">
                {APPOINTMENTS.map((apt, idx) => (
                  <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${apt.status === 'scheduled' ? 'bg-emerald-500/20' : 'bg-slate-700'}`}>
                          {apt.type === 'Psicólogo' ? <Brain className="w-5 h-5 text-emerald-400" /> : <Stethoscope className="w-5 h-5 text-emerald-400" />}
                        </div>
                        <div>
                          <h3 className="text-white font-medium">{apt.type}</h3>
                          <p className="text-slate-400 text-sm">{apt.date} às {apt.time}</p>
                        </div>
                      </div>
                      {apt.status === 'scheduled' ? (
                        <span className="px-3 py-1 text-xs font-bold bg-emerald-500/20 text-emerald-400 rounded-full">AGENDADO</span>
                      ) : (
                        <span className="px-3 py-1 text-xs bg-slate-700 text-slate-400 rounded-full">REALIZADO</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* WhatsApp Support */}
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-6 text-center">
              <Phone className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
              <h3 className="text-white font-semibold mb-2">Agende pelo WhatsApp</h3>
              <p className="text-emerald-300 text-lg font-bold">49 9 99142474</p>
              <p className="text-slate-400 text-sm mt-2">Atendimento 24 horas</p>
            </div>
          </div>
        )}

        {/* Campanhas Tab */}
        {activeTab === 'campanhas' && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-white mb-4">Campanhas de Avaliação</h2>
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-teal-500/20 rounded-lg flex items-center justify-center">
                  <Shield className="w-6 h-6 text-teal-400" />
                </div>
                <div>
                  <h3 className="text-white font-semibold">Avaliação Psicossocial NR-1</h3>
                  <p className="text-slate-400 text-sm">Campanha ativa - Responda até 20/02/2026</p>
                </div>
              </div>
              <Button className="w-full bg-teal-600 hover:bg-teal-700">
                Responder Agora
              </Button>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
              <div className="flex items-center gap-4">
                <CheckCircle2 className="w-8 h-8 text-green-500" />
                <div>
                  <h3 className="text-white font-semibold">Campanha Janeiro 2026</h3>
                  <p className="text-green-400 text-sm">Respondido em 15/01/2026</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Certificados Tab */}
        {activeTab === 'certificados' && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-white mb-4">Meus Certificados</h2>
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-amber-500/20 rounded-lg flex items-center justify-center">
                  <Award className="w-8 h-8 text-amber-400" />
                </div>
                <div className="flex-1">
                  <h3 className="text-white font-semibold">Treinamento NR-1 Completo</h3>
                  <p className="text-slate-400 text-sm">Concluído em 10/01/2026 • 4 horas</p>
                </div>
                <Button variant="outline" className="border-amber-500/50 text-amber-400">
                  Ver Certificado
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Familiares Tab */}
        {activeTab === 'familiares' && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-white mb-4">Dependentes Cadastrados</h2>
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-white font-semibold">Maria da Silva</h3>
                  <p className="text-slate-400 text-sm">Cônjuge • Telemedicina disponível</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-white font-semibold">Pedro da Silva</h3>
                  <p className="text-slate-400 text-sm">Filho • 12 anos • Telemedicina disponível</p>
                </div>
              </div>
            </div>
            <Button className="w-full bg-purple-600 hover:bg-purple-700">
              Adicionar Dependente
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

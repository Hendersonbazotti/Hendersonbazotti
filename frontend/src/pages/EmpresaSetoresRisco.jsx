import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link, useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  AlertTriangle, Users, Calendar, Send, CheckCircle2, Clock,
  ChevronRight, FileText, MessageSquare, Phone, Mail, Building2,
  Clipboard, ExternalLink, RefreshCw, Settings, ArrowLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = process.env.REACT_APP_BACKEND_URL;

const RISK_CONFIG = {
  baixo: { label: 'Baixo', color: 'bg-green-500', textColor: 'text-green-400' },
  moderado: { label: 'Moderado', color: 'bg-yellow-500', textColor: 'text-yellow-400' },
  alto: { label: 'Alto', color: 'bg-orange-500', textColor: 'text-orange-400' },
  critico: { label: 'Crítico', color: 'bg-red-500', textColor: 'text-red-400' },
};

const STATUS_CONFIG = {
  pending: { label: 'Aguardando', color: 'bg-slate-500' },
  sent: { label: 'Enviada', color: 'bg-blue-500' },
  wants_scheduling: { label: 'Quer Agendamento', color: 'bg-amber-500' },
  scheduled: { label: 'Agendada', color: 'bg-purple-500' },
  completed: { label: 'Realizada', color: 'bg-green-500' },
  declined: { label: 'Recusou', color: 'bg-gray-500' },
};

function EmpresaSetoresRisco() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [sectors, setSectors] = useState([]);
  const [config, setConfig] = useState(null);
  const [enabling, setEnabling] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      const [sectorsRes, configRes] = await Promise.all([
        axios.get(`${API}/api/nr1/high-risk-sectors`, { headers }),
        axios.get(`${API}/api/company/telepsico-config`, { headers }),
      ]);
      
      setSectors(sectorsRes.data || []);
      setConfig(configRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePlan = async (sector) => {
    try {
      const res = await axios.post(`${API}/api/nr1/preventive-plan/create`, null, {
        params: {
          sector_id: sector.sector_id,
          sector_name: sector.sector_name,
          round_id: sector.round_id,
          round_name: sector.round_name,
          risk_level: sector.risk_level,
          risk_score: sector.risk_score,
        },
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Plano preventivo criado!');
      navigate(`/dashboard/empresa/setores-risco/${res.data.id}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar plano');
    }
  };

  const handleEnableTelepsico = async () => {
    try {
      setEnabling(true);
      await axios.put(`${API}/api/company/telepsico-config`, null, {
        params: { enabled: true },
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Telepsicologia habilitada!');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao habilitar telepsicologia');
    } finally {
      setEnabling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/dashboard/empresa" className="text-slate-400 hover:text-white">
                ← Voltar
              </Link>
              <div>
                <h1 className="text-xl font-bold text-white">Setores com Risco Psicossocial</h1>
                <p className="text-sm text-slate-400">Protocolo preventivo para setores identificados com alto risco</p>
              </div>
            </div>
            <Button onClick={fetchData} variant="outline" className="border-slate-600 text-slate-300">
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Info Card */}
        {!config?.enabled && (
          <Card className="bg-amber-500/10 border-amber-500/30 mb-6">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5" />
                  <div>
                    <p className="text-amber-400 font-medium">Telepsicologia não habilitada</p>
                    <p className="text-sm text-slate-400 mt-1">
                      O benefício de telepsicologia não está ativo para sua empresa. 
                      Habilite para gerenciar setores de alto risco psicossocial.
                    </p>
                  </div>
                </div>
                <Button 
                  onClick={handleEnableTelepsico}
                  disabled={enabling}
                  className="bg-teal-600 hover:bg-teal-700"
                  data-testid="enable-telepsico-btn"
                >
                  {enabling ? 'Habilitando...' : 'Habilitar Telepsicologia'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-white">{sectors.length}</p>
                  <p className="text-sm text-slate-400">Setores Identificados</p>
                </div>
                <Building2 className="h-8 w-8 text-slate-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-red-400">
                    {sectors.filter(s => s.risk_level === 'critico').length}
                  </p>
                  <p className="text-sm text-slate-400">Risco Crítico</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-500/50" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-orange-400">
                    {sectors.filter(s => s.risk_level === 'alto').length}
                  </p>
                  <p className="text-sm text-slate-400">Risco Alto</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-orange-500/50" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-green-400">
                    {sectors.filter(s => s.has_preventive_plan).length}
                  </p>
                  <p className="text-sm text-slate-400">Com Plano Ativo</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-500/50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sectors List */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Setores com Alto Risco Psicossocial</CardTitle>
            <CardDescription>
              Setores identificados nas rodadas NR-1 que necessitam de acompanhamento preventivo
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {sectors.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <p className="text-slate-400">Nenhum setor com alto risco identificado!</p>
                <p className="text-sm text-slate-500 mt-2">
                  Continue realizando as rodadas NR-1 para monitorar os riscos psicossociais.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-700">
                {sectors.map((sector) => (
                  <div key={`${sector.sector_id}-${sector.round_id}`} className="p-4 hover:bg-slate-700/50 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium text-white">{sector.sector_name}</h3>
                          <Badge className={`${RISK_CONFIG[sector.risk_level]?.color} text-white text-xs`}>
                            {RISK_CONFIG[sector.risk_level]?.label}
                          </Badge>
                          <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                            Score: {sector.risk_score}
                          </Badge>
                          {sector.has_preventive_plan && (
                            <Badge className="bg-teal-500/20 text-teal-400 text-xs">
                              Plano Ativo
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-slate-400 mb-2">
                          Rodada: {sector.round_name}
                        </p>
                        <div className="flex items-center gap-4 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {sector.employee_count} colaboradores
                          </span>
                          <span className="flex items-center gap-1">
                            <FileText className="h-3 w-3" />
                            {sector.response_count} respostas
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {sector.has_preventive_plan ? (
                          <Button
                            onClick={() => navigate(`/dashboard/empresa/setores-risco/${sector.preventive_plan_id}`)}
                            className="bg-teal-600 hover:bg-teal-700"
                          >
                            <ChevronRight className="h-4 w-4 mr-1" />
                            Ver Plano
                          </Button>
                        ) : (
                          <Button
                            onClick={() => handleCreatePlan(sector)}
                            className="bg-amber-600 hover:bg-amber-700"
                          >
                            <Clipboard className="h-4 w-4 mr-1" />
                            Criar Plano Preventivo
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default EmpresaSetoresRisco;

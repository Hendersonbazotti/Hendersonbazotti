import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  Card, CardContent, CardDescription, CardHeader, CardTitle 
} from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  Building2, Users, Clock, AlertTriangle, CheckCircle, XCircle,
  Trash2, Lock, Unlock, RefreshCw, Phone, Mail, Calendar,
  ChevronRight, Eye
} from 'lucide-react';
import { toast } from 'sonner';

const API = process.env.REACT_APP_BACKEND_URL;

const TrialPipelinePage = () => {
  const { token } = useAuth();
  const [pipeline, setPipeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmpresa, setSelectedEmpresa] = useState(null);

  const fetchPipeline = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/crm/trial-pipeline`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPipeline(res.data);
    } catch (error) {
      console.error('Error fetching pipeline:', error);
      toast.error('Erro ao carregar pipeline');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPipeline();
  }, [token]);

  const handleBloquear = async (empresaId) => {
    if (!window.confirm('Tem certeza que deseja bloquear esta empresa?')) return;
    
    try {
      await axios.post(`${API}/api/crm/trial-pipeline/bloquear/${empresaId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Empresa bloqueada');
      fetchPipeline();
    } catch (error) {
      toast.error('Erro ao bloquear empresa');
    }
  };

  const handleExcluir = async (empresaId) => {
    if (!window.confirm('ATENÇÃO: Esta ação irá excluir TODOS os dados da empresa. Continuar?')) return;
    if (!window.confirm('Esta ação é IRREVERSÍVEL. Confirma exclusão?')) return;
    
    try {
      await axios.delete(`${API}/api/crm/trial-pipeline/excluir/${empresaId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Empresa e dados excluídos');
      fetchPipeline();
    } catch (error) {
      toast.error('Erro ao excluir empresa');
    }
  };

  const handleAtivar = async (empresaId) => {
    if (!window.confirm('Confirma ativação desta empresa?')) return;
    
    try {
      await axios.post(`${API}/api/crm/trial-pipeline/ativar/${empresaId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Empresa ativada com sucesso!');
      fetchPipeline();
    } catch (error) {
      toast.error('Erro ao ativar empresa');
    }
  };

  const getStageColor = (color) => {
    const colors = {
      blue: 'bg-blue-500/20 border-blue-500/50 text-blue-400',
      cyan: 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400',
      yellow: 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400',
      orange: 'bg-orange-500/20 border-orange-500/50 text-orange-400',
      red: 'bg-red-500/20 border-red-500/50 text-red-400',
      gray: 'bg-gray-500/20 border-gray-500/50 text-gray-400',
      green: 'bg-green-500/20 border-green-500/50 text-green-400',
    };
    return colors[color] || colors.blue;
  };

  const getStageIcon = (stageId) => {
    const icons = {
      trial_dia_1: Clock,
      trial_dia_3_6: Clock,
      trial_dia_7: AlertTriangle,
      trial_dia_8_9: AlertTriangle,
      trial_bloqueado: Lock,
      trial_excluir: Trash2,
      ativado: CheckCircle,
    };
    return icons[stageId] || Clock;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Building2 className="w-7 h-7 text-teal-400" />
              Pipeline de Trial
            </h1>
            <p className="text-slate-400">
              Empresas indicadas por parceiros em período de teste
            </p>
          </div>
          <Button 
            variant="outline" 
            onClick={fetchPipeline}
            disabled={loading}
            className="border-slate-600"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>

        {/* Legenda dos Prazos */}
        <Card className="bg-slate-800/50 border-slate-700 mb-6">
          <CardContent className="pt-4">
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                <span className="text-slate-300">Dia 1-2: Cadastro</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-cyan-500"></div>
                <span className="text-slate-300">Dia 3-6: Testando</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                <span className="text-slate-300">Dia 7: Aviso de bloqueio</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                <span className="text-slate-300">Dia 8-9: Último prazo</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                <span className="text-slate-300">Dia 10: Bloqueado</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gray-500"></div>
                <span className="text-slate-300">Dia 12+: Excluir</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                <span className="text-slate-300">Ativado</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pipeline Kanban */}
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-4 min-w-max">
            {pipeline.map((stage) => {
              const StageIcon = getStageIcon(stage.id);
              
              return (
                <div 
                  key={stage.id}
                  className={`w-72 rounded-lg border ${getStageColor(stage.color)} p-3`}
                >
                  {/* Stage Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <StageIcon className="w-4 h-4" />
                      <span className="font-medium text-sm">{stage.label}</span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {stage.count}
                    </Badge>
                  </div>

                  {/* Empresas */}
                  <div className="space-y-2 max-h-[500px] overflow-y-auto">
                    {stage.empresas.length === 0 ? (
                      <div className="text-center py-8 text-slate-500 text-sm">
                        Nenhuma empresa
                      </div>
                    ) : (
                      stage.empresas.map((empresa) => (
                        <Card 
                          key={empresa.id}
                          className="bg-slate-800/80 border-slate-600 cursor-pointer hover:border-slate-500 transition-colors"
                          onClick={() => setSelectedEmpresa(empresa)}
                        >
                          <CardContent className="p-3">
                            <div className="font-medium text-white text-sm truncate mb-1">
                              {empresa.razao_social}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                              <Clock className="w-3 h-3" />
                              <span>Dia {empresa.dias_trial} de trial</span>
                            </div>
                            {empresa.parceiro_nome && (
                              <div className="text-xs text-teal-400 mb-2">
                                Indicado por: {empresa.parceiro_nome}
                              </div>
                            )}
                            {empresa.num_funcionarios > 0 && (
                              <div className="flex items-center gap-1 text-xs text-slate-400">
                                <Users className="w-3 h-3" />
                                <span>{empresa.num_funcionarios} funcionários</span>
                              </div>
                            )}
                            
                            {/* Actions */}
                            <div className="flex gap-1 mt-2 pt-2 border-t border-slate-700">
                              {stage.id === 'ativado' ? (
                                <Badge className="bg-green-500/20 text-green-400 text-xs">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Ativo
                                </Badge>
                              ) : (
                                <>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 px-2 text-xs text-green-400 hover:bg-green-500/20"
                                    onClick={(e) => { e.stopPropagation(); handleAtivar(empresa.id); }}
                                  >
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    Ativar
                                  </Button>
                                  {!empresa.bloqueada && stage.id !== 'trial_dia_1' && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-6 px-2 text-xs text-orange-400 hover:bg-orange-500/20"
                                      onClick={(e) => { e.stopPropagation(); handleBloquear(empresa.id); }}
                                    >
                                      <Lock className="w-3 h-3 mr-1" />
                                      Bloquear
                                    </Button>
                                  )}
                                  {(stage.id === 'trial_bloqueado' || stage.id === 'trial_excluir') && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-6 px-2 text-xs text-red-400 hover:bg-red-500/20"
                                      onClick={(e) => { e.stopPropagation(); handleExcluir(empresa.id); }}
                                    >
                                      <Trash2 className="w-3 h-3 mr-1" />
                                      Excluir
                                    </Button>
                                  )}
                                </>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Empty State */}
        {pipeline.every(s => s.count === 0) && !loading && (
          <Card className="bg-slate-800/50 border-slate-700 mt-8">
            <CardContent className="py-12 text-center">
              <Building2 className="w-12 h-12 text-slate-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">
                Nenhuma empresa em trial
              </h3>
              <p className="text-slate-400">
                Quando parceiros indicarem empresas que se cadastrarem, elas aparecerão aqui.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default TrialPipelinePage;

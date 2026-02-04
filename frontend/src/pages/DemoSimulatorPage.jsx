import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Play, Pause, CheckCircle2, XCircle, Users, Clock, 
  ArrowLeft, BarChart3, Smartphone, RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';

const API = process.env.REACT_APP_BACKEND_URL;

// Answer options labels
const ANSWER_LABELS = ['Nunca', 'Raramente', 'Às vezes', 'Frequentemente', 'Sempre'];

export default function DemoSimulatorPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [simulatorData, setSimulatorData] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [error, setError] = useState(null);
  
  // State for each sector's simulation
  const [sectorStates, setSectorStates] = useState({});
  
  // Refs for intervals
  const intervalsRef = useRef({});

  useEffect(() => {
    fetchSimulatorData();
    return () => {
      // Cleanup intervals on unmount
      Object.values(intervalsRef.current).forEach(clearInterval);
    };
  }, [campaignId]);

  const fetchSimulatorData = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/demo/campaign/${campaignId}/simulator-data`);
      setSimulatorData(res.data);
      
      // Initialize sector states
      const initialStates = {};
      res.data.sectors.forEach(sector => {
        const config = res.data.sectors_config.find(c => c.sector_id === sector.id) || {
          respondents_count: 0,
          target_risk: 'medium'
        };
        
        const employees = res.data.employees_by_sector[sector.id] || [];
        const respondents = employees.slice(0, config.respondents_count);
        
        // Assign risk profiles to respondents
        const risks = assignRiskProfiles(respondents.length, config.target_risk);
        
        initialStates[sector.id] = {
          sector_name: sector.name,
          total_employees: employees.length,
          respondents_count: config.respondents_count,
          target_risk: config.target_risk,
          employees: respondents.map((emp, idx) => ({
            ...emp,
            assigned_risk: risks[idx] || 'medium'
          })),
          current_employee_index: 0,
          current_question_index: 0,
          responses_submitted: 0,
          status: 'waiting', // waiting, running, completed
          current_answers: {}
        };
      });
      
      setSectorStates(initialStates);
    } catch (err) {
      console.error('Error loading simulator data:', err);
      setError(err.response?.data?.detail || 'Erro ao carregar dados do simulador');
    } finally {
      setLoading(false);
    }
  };

  const assignRiskProfiles = (count, targetRisk) => {
    if (count === 0) return [];
    
    const distributions = {
      low: { low: 80, medium: 15, high: 5 },
      medium: { low: 20, medium: 60, high: 20 },
      high: { low: 10, medium: 20, high: 70 }
    };
    
    const dist = distributions[targetRisk] || distributions.medium;
    
    const lowCount = Math.round(count * dist.low / 100);
    const highCount = Math.round(count * dist.high / 100);
    const mediumCount = count - lowCount - highCount;
    
    const risks = [
      ...Array(lowCount).fill('low'),
      ...Array(Math.max(0, mediumCount)).fill('medium'),
      ...Array(highCount).fill('high')
    ];
    
    // Shuffle
    for (let i = risks.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [risks[i], risks[j]] = [risks[j], risks[i]];
    }
    
    return risks;
  };

  const generateAnswer = (question, riskProfile) => {
    const isInverted = question.inverted;
    const weights = {
      low: isInverted ? [1, 4, 15, 30, 50] : [50, 30, 15, 4, 1],
      medium: [5, 20, 50, 20, 5],
      high: isInverted ? [50, 30, 15, 4, 1] : [1, 4, 15, 30, 50]
    };
    
    const w = weights[riskProfile] || weights.medium;
    const total = w.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    
    for (let i = 0; i < 5; i++) {
      r -= w[i];
      if (r <= 0) return i;
    }
    return 2;
  };

  const startSimulation = () => {
    if (isRunning) return;
    
    setIsRunning(true);
    
    // Start simulation for each sector that has respondents
    Object.keys(sectorStates).forEach(sectorId => {
      const state = sectorStates[sectorId];
      if (state.respondents_count > 0 && state.status !== 'completed') {
        setSectorStates(prev => ({
          ...prev,
          [sectorId]: { ...prev[sectorId], status: 'running' }
        }));
        
        // Start interval for this sector
        startSectorSimulation(sectorId);
      }
    });
  };

  const startSectorSimulation = (sectorId) => {
    // Clear any existing interval
    if (intervalsRef.current[sectorId]) {
      clearInterval(intervalsRef.current[sectorId]);
    }
    
    // Set interval for 4 seconds
    intervalsRef.current[sectorId] = setInterval(() => {
      processNextAnswer(sectorId);
    }, 4000);
    
    // Process first answer immediately
    processNextAnswer(sectorId);
  };

  const processNextAnswer = useCallback(async (sectorId) => {
    const state = sectorStates[sectorId];
    if (!state || state.status === 'completed') {
      clearInterval(intervalsRef.current[sectorId]);
      return;
    }
    
    const questions = simulatorData.questions;
    const currentEmployee = state.employees[state.current_employee_index];
    
    if (!currentEmployee) {
      // No more employees
      clearInterval(intervalsRef.current[sectorId]);
      setSectorStates(prev => ({
        ...prev,
        [sectorId]: { ...prev[sectorId], status: 'completed' }
      }));
      return;
    }
    
    const currentQuestion = questions[state.current_question_index];
    
    if (!currentQuestion) {
      // All questions answered for this employee, submit and move to next
      try {
        await axios.post(`${API}/api/demo/campaign/${campaignId}/submit-response`, {
          employee_id: currentEmployee.id,
          department_id: sectorId,
          shift_id: currentEmployee.shift_id,
          role_id: currentEmployee.role_id,
          answers: state.current_answers,
          target_risk: currentEmployee.assigned_risk
        });
      } catch (err) {
        console.error('Error submitting response:', err);
      }
      
      const nextEmployeeIndex = state.current_employee_index + 1;
      
      if (nextEmployeeIndex >= state.employees.length) {
        // All employees done
        clearInterval(intervalsRef.current[sectorId]);
        setSectorStates(prev => ({
          ...prev,
          [sectorId]: {
            ...prev[sectorId],
            status: 'completed',
            responses_submitted: prev[sectorId].responses_submitted + 1
          }
        }));
        return;
      }
      
      setSectorStates(prev => ({
        ...prev,
        [sectorId]: {
          ...prev[sectorId],
          current_employee_index: nextEmployeeIndex,
          current_question_index: 0,
          current_answers: {},
          responses_submitted: prev[sectorId].responses_submitted + 1
        }
      }));
      return;
    }
    
    // Generate answer for current question
    const answer = generateAnswer(currentQuestion, currentEmployee.assigned_risk);
    
    setSectorStates(prev => ({
      ...prev,
      [sectorId]: {
        ...prev[sectorId],
        current_answers: {
          ...prev[sectorId].current_answers,
          [currentQuestion.id]: answer
        },
        current_question_index: prev[sectorId].current_question_index + 1
      }
    }));
  }, [sectorStates, simulatorData, campaignId]);

  const submitResponse = async (sectorId, state) => {
    try {
      const employee = state.employees[state.current_employee_index];
      if (!employee) return;
      
      await axios.post(`${API}/api/demo/campaign/${campaignId}/submit-response`, {
        employee_id: employee.id,
        department_id: sectorId,
        shift_id: employee.shift_id,
        role_id: employee.role_id,
        answers: state.current_answers,
        target_risk: employee.assigned_risk
      });
    } catch (err) {
      console.error('Error submitting response:', err);
    }
  };

  // Check if all sectors completed
  useEffect(() => {
    if (!simulatorData || !isRunning) return;
    
    const allCompleted = Object.values(sectorStates).every(
      s => s.respondents_count === 0 || s.status === 'completed'
    );
    
    if (allCompleted && isRunning) {
      setIsCompleted(true);
      setIsRunning(false);
      // Cleanup all intervals
      Object.values(intervalsRef.current).forEach(clearInterval);
    }
  }, [sectorStates, isRunning, simulatorData]);

  const pauseSimulation = () => {
    setIsRunning(false);
    Object.values(intervalsRef.current).forEach(clearInterval);
    
    // Mark all running sectors as paused
    setSectorStates(prev => {
      const newState = { ...prev };
      Object.keys(newState).forEach(sectorId => {
        if (newState[sectorId].status === 'running') {
          newState[sectorId] = { ...newState[sectorId], status: 'paused' };
        }
      });
      return newState;
    });
  };

  const totalResponses = Object.values(sectorStates).reduce(
    (sum, s) => sum + s.responses_submitted, 0
  );
  const totalTarget = Object.values(sectorStates).reduce(
    (sum, s) => sum + s.respondents_count, 0
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-400">Carregando simulador...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Card className="bg-red-500/10 border-red-500/30 max-w-md">
          <CardContent className="p-6 text-center">
            <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Erro</h2>
            <p className="text-red-300">{error}</p>
            <Button 
              onClick={() => navigate(-1)}
              className="mt-4"
              variant="outline"
            >
              Voltar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              onClick={() => navigate('/dashboard/empresa')}
              variant="ghost"
              className="text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Smartphone className="h-6 w-6 text-purple-400" />
                Simulador Demo – 10 Celulares
              </h1>
              <p className="text-slate-400 text-sm">
                Campanha: {simulatorData?.campaign?.name || 'N/A'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <Badge className="bg-purple-600 text-white px-4 py-1">
              {totalResponses} / {totalTarget} respostas
            </Badge>
            
            {!isRunning && !isCompleted && (
              <Button 
                onClick={startSimulation}
                className="bg-green-600 hover:bg-green-700"
                data-testid="start-simulation-btn"
              >
                <Play className="h-4 w-4 mr-2" />
                Iniciar Simulação
              </Button>
            )}
            
            {isRunning && (
              <Button 
                onClick={pauseSimulation}
                className="bg-amber-600 hover:bg-amber-700"
              >
                <Pause className="h-4 w-4 mr-2" />
                Pausar
              </Button>
            )}
          </div>
        </div>
        
        {/* Global Progress */}
        <div className="mt-4 bg-slate-800 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-400">Progresso Geral</span>
            <span className="text-sm font-medium text-purple-400">
              {totalTarget > 0 ? Math.round((totalResponses / totalTarget) * 100) : 0}%
            </span>
          </div>
          <Progress 
            value={totalTarget > 0 ? (totalResponses / totalTarget) * 100 : 0} 
            className="h-2"
          />
        </div>
      </div>

      {/* Completion Overlay */}
      {isCompleted && (
        <div className="fixed inset-0 bg-slate-900/90 flex items-center justify-center z-50">
          <Card className="bg-slate-800 border-green-500/50 max-w-md">
            <CardContent className="p-8 text-center">
              <CheckCircle2 className="h-16 w-16 text-green-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">Campanha Encerrada!</h2>
              <p className="text-slate-400 mb-6">
                {totalResponses} respostas foram registradas com sucesso.
                Os relatórios estão prontos para análise.
              </p>
              <div className="flex gap-3 justify-center">
                <Button
                  onClick={() => navigate('/dashboard/empresa')}
                  className="bg-teal-600 hover:bg-teal-700"
                  data-testid="go-to-dashboard-btn"
                >
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Voltar ao Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 10 Phone Screens Grid */}
      <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-4">
        {Object.entries(sectorStates).map(([sectorId, state]) => (
          <PhoneScreen 
            key={sectorId}
            state={state}
            questions={simulatorData?.questions || []}
            isRunning={isRunning}
          />
        ))}
      </div>
    </div>
  );
}

// Phone Screen Component
function PhoneScreen({ state, questions, isRunning }) {
  const currentEmployee = state.employees[state.current_employee_index];
  const currentQuestion = questions[state.current_question_index] || null;
  const currentAnswer = currentQuestion ? state.current_answers[currentQuestion.id] : null;
  
  const getStatusColor = () => {
    switch (state.status) {
      case 'completed': return 'border-green-500';
      case 'running': return 'border-purple-500 animate-pulse';
      case 'paused': return 'border-amber-500';
      default: return 'border-slate-600';
    }
  };
  
  const getRiskBadgeColor = (risk) => {
    switch (risk) {
      case 'low': return 'bg-green-500';
      case 'high': return 'bg-red-500';
      default: return 'bg-yellow-500';
    }
  };

  return (
    <div className={`bg-slate-800 rounded-2xl border-2 ${getStatusColor()} overflow-hidden flex flex-col`}
         style={{ minHeight: '400px' }}
    >
      {/* Phone Header - Sector Name */}
      <div className="bg-slate-700 px-3 py-2 flex items-center justify-between">
        <span className="text-sm font-medium text-white truncate">{state.sector_name}</span>
        {state.status === 'completed' && (
          <CheckCircle2 className="h-4 w-4 text-green-400" />
        )}
      </div>
      
      {/* Phone Content */}
      <div className="flex-1 p-3 flex flex-col">
        {state.respondents_count === 0 ? (
          <div className="flex-1 flex items-center justify-center text-slate-500 text-sm text-center">
            0 respondentes configurados
          </div>
        ) : state.status === 'completed' ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <CheckCircle2 className="h-10 w-10 text-green-400 mb-2" />
            <p className="text-green-400 font-medium">Concluído!</p>
            <p className="text-xs text-slate-400 mt-1">
              {state.responses_submitted} respostas
            </p>
          </div>
        ) : state.status === 'waiting' ? (
          <div className="flex-1 flex items-center justify-center text-slate-500 text-sm text-center">
            Aguardando início...
          </div>
        ) : (
          <>
            {/* Current Question */}
            {currentQuestion && (
              <div className="mb-3">
                <p className="text-xs text-purple-400 mb-1">
                  Pergunta {state.current_question_index + 1}/{questions.length}
                </p>
                <p className="text-xs text-white leading-tight line-clamp-3">
                  {currentQuestion.text}
                </p>
              </div>
            )}
            
            {/* Answer Options */}
            <div className="space-y-1 mb-3">
              {ANSWER_LABELS.map((label, idx) => (
                <div 
                  key={idx}
                  className={`px-2 py-1 rounded text-xs ${
                    currentAnswer === idx 
                      ? 'bg-purple-500 text-white' 
                      : 'bg-slate-700 text-slate-400'
                  }`}
                >
                  {label}
                </div>
              ))}
            </div>
            
            {/* Progress */}
            <div className="mt-auto">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>Progresso</span>
                <span>{state.current_question_index}/{questions.length}</span>
              </div>
              <Progress 
                value={(state.current_question_index / questions.length) * 100} 
                className="h-1"
              />
            </div>
          </>
        )}
      </div>
      
      {/* Phone Footer - Current Respondent */}
      <div className="bg-slate-700/50 px-3 py-2">
        {currentEmployee ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 overflow-hidden">
              <Users className="h-3 w-3 text-slate-400 flex-shrink-0" />
              <span className="text-xs text-slate-300 truncate">
                {currentEmployee.first_name} {currentEmployee.last_name}
              </span>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <span className="text-xs text-slate-400">
                {state.current_employee_index + 1}/{state.respondents_count}
              </span>
              <Badge className={`${getRiskBadgeColor(currentEmployee.assigned_risk)} text-white text-xs px-1`}>
                {currentEmployee.assigned_risk[0].toUpperCase()}
              </Badge>
            </div>
          </div>
        ) : state.respondents_count > 0 ? (
          <div className="text-xs text-slate-500 text-center">
            {state.responses_submitted}/{state.respondents_count} enviados
          </div>
        ) : (
          <div className="text-xs text-slate-500 text-center">
            Sem respondentes
          </div>
        )}
      </div>
    </div>
  );
}

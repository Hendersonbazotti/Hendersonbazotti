import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  ClipboardList, CheckCircle2, AlertCircle, Building2, Users,
  Clock, ChevronRight, ChevronLeft, Send, Loader2, Shield, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from '@/components/ui/progress';

const API = process.env.REACT_APP_BACKEND_URL;

function ResponderCampanha() {
  const { token } = useParams();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);
  
  // Rate Limiting / Capacity Check
  const [capacityStatus, setCapacityStatus] = useState('checking'); // checking, available, unavailable, granted
  const [capacityInfo, setCapacityInfo] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [countdown, setCountdown] = useState(0);
  
  // Dados da campanha
  const [company, setCompany] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [roles, setRoles] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [options, setOptions] = useState([]);
  
  // Respostas do usuário
  const [step, setStep] = useState(1); // 1: identificação, 2: perguntas, 3: concluído
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedShift, setSelectedShift] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [answers, setAnswers] = useState({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  // Formatador de tempo
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Countdown timer
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0 && capacityStatus === 'unavailable') {
      checkCapacity();
    }
  }, [countdown, capacityStatus]);

  // Heartbeat para manter sessão ativa
  useEffect(() => {
    if (sessionId && capacityStatus === 'granted') {
      const interval = setInterval(async () => {
        try {
          await axios.post(`${API}/api/capacity/heartbeat/${sessionId}`);
        } catch (err) {
          console.error('Heartbeat error:', err);
        }
      }, 5 * 60 * 1000); // A cada 5 minutos
      
      return () => clearInterval(interval);
    }
  }, [sessionId, capacityStatus]);

  // Verificação inicial de capacidade
  useEffect(() => {
    checkCapacity();
  }, [token]);

  const checkCapacity = async () => {
    try {
      setCapacityStatus('checking');
      
      // Primeiro verificar manutenção
      const maintenanceRes = await axios.get(`${API}/api/maintenance/status`);
      if (maintenanceRes.data.maintenance_mode) {
        setCapacityStatus('maintenance');
        setCapacityInfo({ message: maintenanceRes.data.message });
        setLoading(false);
        return;
      }
      
      // Verificar capacidade
      const capacityRes = await axios.get(`${API}/api/capacity/check`);
      setCapacityInfo(capacityRes.data);
      
      if (capacityRes.data.available) {
        // Solicitar acesso
        await requestAccess();
      } else {
        setCapacityStatus('unavailable');
        setCountdown(capacityRes.data.retry_in_minutes ? capacityRes.data.retry_in_minutes * 60 : 1800);
        setLoading(false);
      }
    } catch (err) {
      console.error('Error checking capacity:', err);
      // Em caso de erro na verificação, continuar normalmente
      setCapacityStatus('granted');
      fetchSurveyData();
    }
  };

  const requestAccess = async () => {
    try {
      const response = await axios.post(`${API}/api/capacity/request-access?campaign_id=${token}`);
      
      if (response.data.access_granted) {
        setSessionId(response.data.session_id);
        setCapacityStatus('granted');
        fetchSurveyData();
      }
    } catch (err) {
      if (err.response?.status === 503) {
        const data = err.response.data.detail || err.response.data;
        setCapacityInfo(data);
        setCapacityStatus('unavailable');
        setCountdown(data?.retry_in_minutes ? data.retry_in_minutes * 60 : 1800);
      } else {
        // Em caso de outro erro, continuar normalmente
        setCapacityStatus('granted');
        fetchSurveyData();
      }
      setLoading(false);
    }
  };

  const releaseSession = async () => {
    if (sessionId) {
      try {
        await axios.post(`${API}/api/capacity/release/${sessionId}`);
      } catch (err) {
        console.error('Error releasing session:', err);
      }
    }
  };

  const fetchSurveyData = async () => {
    try {
      const response = await axios.get(`${API}/api/nr1/survey/${token}`);
      setCompany(response.data.company);
      setCampaign(response.data.campaign);
      setDepartments(response.data.departments || []);
      setShifts(response.data.shifts || []);
      setRoles(response.data.roles || []);
      setQuestions(response.data.questions || []);
      setOptions(response.data.options || []);
    } catch (err) {
      console.error('Error fetching survey:', err);
      if (err.response?.status === 404) {
        setError('Campanha não encontrada. Verifique o link.');
      } else if (err.response?.status === 400) {
        setError(err.response?.data?.detail || 'Esta campanha não está aberta para respostas.');
      } else {
        setError('Erro ao carregar a pesquisa. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStartSurvey = () => {
    if (!selectedDepartment) {
      toast.error('Selecione seu setor');
      return;
    }
    if (!selectedShift) {
      toast.error('Selecione seu turno');
      return;
    }
    if (!selectedRole && roles.length > 0) {
      toast.error('Selecione seu cargo');
      return;
    }
    setStep(2);
  };

  const handleAnswer = (questionId, value) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const handleNextQuestion = () => {
    const currentQ = questions[currentQuestionIndex];
    if (!answers[currentQ.id] && answers[currentQ.id] !== 0) {
      toast.error('Selecione uma resposta');
      return;
    }
    
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handlePrevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await axios.post(`${API}/api/nr1/survey/${token}/submit`, {
        department_id: selectedDepartment,
        shift_id: selectedShift,
        role_id: selectedRole,
        unit_id: null,
        answers: answers
      });
      setSubmitted(true);
      setStep(3);
      // Liberar sessão após conclusão
      await releaseSession();
    } catch (err) {
      console.error('Error submitting:', err);
      toast.error(err.response?.data?.detail || 'Erro ao enviar respostas');
    } finally {
      setSubmitting(false);
    }
  };

  // === UI DE CAPACIDADE EXCEDIDA ===
  if (capacityStatus === 'unavailable' || capacityStatus === 'maintenance') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-cyan-900 flex items-center justify-center p-4">
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 max-w-md w-full text-center border border-white/20">
          
          {capacityStatus === 'maintenance' ? (
            <>
              <div className="w-20 h-20 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Shield className="w-10 h-10 text-yellow-400" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                Plataforma em Manutenção
              </h2>
              <p className="text-blue-200 mb-6">
                {capacityInfo?.message || 'Estamos realizando melhorias. Voltamos em breve!'}
              </p>
            </>
          ) : (
            <>
              <div className="w-20 h-20 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Users className="w-10 h-10 text-orange-400" />
              </div>
              
              <h2 className="text-2xl font-bold text-white mb-2">
                Plataforma com alta demanda
              </h2>
              
              <p className="text-blue-200 mb-6">
                {capacityInfo?.message || 'Muitos colaboradores estão respondendo neste momento. Por favor, aguarde alguns minutos.'}
              </p>

              <div className="bg-white/5 rounded-xl p-6 mb-6">
                <div className="flex items-center justify-center gap-2 text-cyan-300 mb-3">
                  <Clock className="w-5 h-5" />
                  <span className="text-sm">Tente novamente em</span>
                </div>
                <div className="text-5xl font-bold text-white mb-2">
                  {formatTime(countdown)}
                </div>
                <p className="text-blue-300 text-sm">
                  A página será atualizada automaticamente
                </p>
              </div>

              <div className="bg-blue-500/10 rounded-lg p-4 mb-6 text-left">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-200">
                    <p className="font-medium mb-1">Por que isso acontece?</p>
                    <p>Para garantir a qualidade e estabilidade, limitamos o número de pessoas respondendo simultaneamente. Sua avaliação será processada corretamente quando houver disponibilidade.</p>
                  </div>
                </div>
              </div>

              {capacityInfo?.current_users !== undefined && capacityInfo?.max_users !== undefined && (
                <div className="flex items-center justify-center gap-4 text-sm text-blue-200 mb-4">
                  <span className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {capacityInfo.current_users} / {capacityInfo.max_users} usuários
                  </span>
                </div>
              )}
            </>
          )}

          <button
            onClick={checkCapacity}
            disabled={countdown > 0 && capacityStatus !== 'maintenance'}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white py-3 px-6 rounded-xl font-semibold flex items-center justify-center gap-2 hover:from-cyan-400 hover:to-blue-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className="w-5 h-5" />
            {countdown > 0 ? 'Aguarde...' : 'Verificar Novamente'}
          </button>

        </div>
      </div>
    );
  }

  // === UI DE VERIFICAÇÃO ===
  if (capacityStatus === 'checking') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-teal-600 mx-auto mb-4" />
          <p className="text-slate-600">Verificando disponibilidade...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-teal-600 mx-auto mb-4" />
          <p className="text-slate-600">Carregando pesquisa...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Ops!</h1>
          <p className="text-slate-600 mb-6">{error}</p>
          <p className="text-sm text-slate-400">
            Se o problema persistir, entre em contato com o RH da sua empresa.
          </p>
        </div>
      </div>
    );
  }

  // Step 3: Conclusão
  if (step === 3 || submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md text-center" data-testid="survey-success">
          <CheckCircle2 className="h-20 w-20 text-green-500 mx-auto mb-6" />
          <h1 className="text-3xl font-bold text-slate-900 mb-3">Obrigado!</h1>
          <p className="text-lg text-slate-600 mb-6">
            Sua resposta foi registrada com sucesso.
          </p>
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <p className="text-green-700 text-sm">
              Suas respostas são 100% anônimas e serão utilizadas para melhorar o ambiente de trabalho.
            </p>
          </div>
          <p className="text-sm text-slate-400">
            Você já pode fechar esta página.
          </p>
        </div>
      </div>
    );
  }

  // Step 1: Identificação (setor/turno)
  if (step === 1) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 py-8 px-4" data-testid="survey-identification">
        <div className="max-w-lg mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-teal-600 rounded-2xl mb-4">
              <ClipboardList className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">
              Avaliação de Bem-Estar
            </h1>
            <p className="text-slate-600">
              {company?.name}
            </p>
            {campaign?.name && (
              <p className="text-sm text-teal-600 font-medium mt-1">
                {campaign.name}
              </p>
            )}
          </div>

          {/* Info Card */}
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <div className="flex items-center gap-3 mb-4 text-teal-700 bg-teal-50 p-3 rounded-lg">
              <Shield className="h-5 w-5" />
              <span className="text-sm font-medium">100% Anônimo</span>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400" />
                <span>5-10 minutos</span>
              </div>
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-slate-400" />
                <span>{questions.length} perguntas</span>
              </div>
            </div>

            <p className="text-sm text-slate-500 mb-6">
              Para gerar relatórios por área, precisamos saber seu setor, turno e cargo. 
              Essa informação NÃO identifica você individualmente.
            </p>

            {/* Seleção de Setor */}
            <div className="space-y-4">
              <div>
                <Label className="text-slate-700 mb-2 block">Seu Setor *</Label>
                <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                  <SelectTrigger data-testid="select-department" className="bg-white">
                    <SelectValue placeholder={departments.length === 0 ? "Carregando setores..." : "Selecione seu setor"} />
                  </SelectTrigger>
                  <SelectContent className="z-[9999] bg-white">
                    {departments.length === 0 ? (
                      <div className="p-2 text-sm text-slate-500">Nenhum setor disponível</div>
                    ) : (
                      departments.map(dept => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-slate-700 mb-2 block">Seu Turno *</Label>
                <Select value={selectedShift} onValueChange={setSelectedShift}>
                  <SelectTrigger data-testid="select-shift" className="bg-white">
                    <SelectValue placeholder={shifts.length === 0 ? "Carregando turnos..." : "Selecione seu turno"} />
                  </SelectTrigger>
                  <SelectContent className="z-[9999] bg-white">
                    {shifts.length === 0 ? (
                      <div className="p-2 text-sm text-slate-500">Nenhum turno disponível</div>
                    ) : (
                      shifts.map(shift => (
                        <SelectItem key={shift.id} value={shift.id}>
                          {shift.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              {roles.length > 0 && (
                <div>
                  <Label className="text-slate-700 mb-2 block">Seu Cargo *</Label>
                  <Select value={selectedRole} onValueChange={setSelectedRole}>
                    <SelectTrigger data-testid="select-role" className="bg-white">
                      <SelectValue placeholder="Selecione seu cargo" />
                    </SelectTrigger>
                    <SelectContent className="z-[9999] bg-white">
                      {roles.map(role => (
                        <SelectItem key={role.id} value={role.id}>
                          {role.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </div>

          <Button 
            onClick={handleStartSurvey}
            className="w-full bg-teal-600 hover:bg-teal-700 h-12 text-lg"
            data-testid="start-survey-btn"
          >
            Iniciar Pesquisa
            <ChevronRight className="h-5 w-5 ml-2" />
          </Button>
        </div>
      </div>
    );
  }

  // Step 2: Perguntas
  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 py-8 px-4" data-testid="survey-questions">
      <div className="max-w-lg mx-auto">
        {/* Progress */}
        <div className="mb-6">
          <div className="flex justify-between text-sm text-slate-600 mb-2">
            <span>Pergunta {currentQuestionIndex + 1} de {questions.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Question Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="mb-6">
            <span className="text-xs font-medium text-teal-600 bg-teal-50 px-2 py-1 rounded">
              {currentQuestion?.category?.replace('_', ' ').toUpperCase()}
            </span>
          </div>
          
          <h2 className="text-xl font-semibold text-slate-900 mb-8">
            {currentQuestion?.text}
          </h2>

          {/* Options */}
          <div className="space-y-3">
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => handleAnswer(currentQuestion.id, option.value)}
                className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                  answers[currentQuestion?.id] === option.value
                    ? 'border-teal-500 bg-teal-50 text-teal-700'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
                data-testid={`option-${option.value}`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                    answers[currentQuestion?.id] === option.value
                      ? 'border-teal-500 bg-teal-500'
                      : 'border-slate-300'
                  }`}>
                    {answers[currentQuestion?.id] === option.value && (
                      <div className="w-2 h-2 bg-white rounded-full" />
                    )}
                  </div>
                  <span className="font-medium">{option.label}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Navigation */}
        <div className="flex gap-3">
          {currentQuestionIndex > 0 && (
            <Button 
              variant="outline" 
              onClick={handlePrevQuestion}
              className="flex-1 h-12"
            >
              <ChevronLeft className="h-5 w-5 mr-2" />
              Anterior
            </Button>
          )}
          <Button 
            onClick={handleNextQuestion}
            disabled={submitting}
            className={`flex-1 h-12 ${currentQuestionIndex === 0 ? 'w-full' : ''} bg-teal-600 hover:bg-teal-700`}
            data-testid="next-question-btn"
          >
            {submitting ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                Enviando...
              </>
            ) : currentQuestionIndex === questions.length - 1 ? (
              <>
                Enviar Respostas
                <Send className="h-5 w-5 ml-2" />
              </>
            ) : (
              <>
                Próxima
                <ChevronRight className="h-5 w-5 ml-2" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ResponderCampanha;

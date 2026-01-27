import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  CheckCircle2, ArrowRight, ArrowLeft, Building2, Clock, 
  Briefcase, MapPin, Shield, RotateCcw, AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const API = process.env.REACT_APP_BACKEND_URL;

function NR1Kiosk() {
  const { companyId, campaignId } = useParams();
  const [searchParams] = useSearchParams();
  
  const [stage, setStage] = useState('loading'); // loading, selection, questions, success, error
  const [data, setData] = useState(null);
  const [selection, setSelection] = useState({
    department_id: searchParams.get('departmentId') || '',
    shift_id: searchParams.get('shiftId') || '',
    role_id: searchParams.get('roleId') || '',
    unit_id: searchParams.get('unitId') || ''
  });
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Pre-fixed mode detection
  const isPreFixed = searchParams.get('departmentId') || searchParams.get('shiftId');

  useEffect(() => {
    fetchKioskData();
  }, [companyId, campaignId]);

  const fetchKioskData = async () => {
    try {
      const res = await axios.get(`${API}/api/nr1/kiosk/${companyId}/${campaignId}`);
      setData(res.data);
      
      // If pre-fixed, go directly to questions
      if (isPreFixed && searchParams.get('departmentId') && searchParams.get('shiftId')) {
        setStage('questions');
      } else {
        setStage('selection');
      }
    } catch (error) {
      console.error('Error:', error);
      setStage('error');
    }
  };

  const startQuestionnaire = () => {
    if (!selection.department_id || !selection.shift_id) {
      toast.error('Selecione o setor e o turno');
      return;
    }
    setStage('questions');
  };

  const handleAnswer = (value) => {
    const question = data.questions[currentQuestion];
    setAnswers({ ...answers, [question.id]: value });
    
    if (currentQuestion < data.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      submitResponses({ ...answers, [question.id]: value });
    }
  };

  const submitResponses = async (finalAnswers) => {
    setSubmitting(true);
    try {
      await axios.post(`${API}/api/nr1/kiosk/${companyId}/${campaignId}/submit`, {
        department_id: selection.department_id,
        shift_id: selection.shift_id,
        role_id: selection.role_id || null,
        unit_id: selection.unit_id || null,
        answers: finalAnswers
      });
      setStage('success');
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao enviar resposta');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSelection({
      department_id: searchParams.get('departmentId') || '',
      shift_id: searchParams.get('shiftId') || '',
      role_id: '',
      unit_id: ''
    });
    setCurrentQuestion(0);
    setAnswers({});
    setStage(isPreFixed ? 'questions' : 'selection');
  };

  // Loading state
  if (stage === 'loading') {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-400"></div>
      </div>
    );
  }

  // Error state
  if (stage === 'error') {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl p-8 max-w-md text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Campanha Indisponível</h1>
          <p className="text-slate-600">
            Esta campanha não está aberta para respostas ou não existe.
          </p>
        </div>
      </div>
    );
  }

  // Selection stage
  if (stage === 'selection') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-teal-600" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">
              Avaliação NR-1 Psicossocial
            </h1>
            <p className="text-slate-600">
              {data?.company?.name}
            </p>
            <p className="text-sm text-slate-500 mt-1">
              {data?.campaign?.name}
            </p>
          </div>

          <div className="space-y-4 mb-8">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <Building2 className="w-4 h-4 inline mr-1" />
                Setor *
              </label>
              <Select
                value={selection.department_id}
                onValueChange={(v) => setSelection({...selection, department_id: v})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione seu setor" />
                </SelectTrigger>
                <SelectContent>
                  {data?.departments?.map(d => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <Clock className="w-4 h-4 inline mr-1" />
                Turno *
              </label>
              <Select
                value={selection.shift_id}
                onValueChange={(v) => setSelection({...selection, shift_id: v})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione seu turno" />
                </SelectTrigger>
                <SelectContent>
                  {data?.shifts?.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {data?.roles?.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <Briefcase className="w-4 h-4 inline mr-1" />
                  Cargo (opcional)
                </label>
                <Select
                  value={selection.role_id}
                  onValueChange={(v) => setSelection({...selection, role_id: v})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione seu cargo" />
                  </SelectTrigger>
                  <SelectContent>
                    {data?.roles?.map(r => (
                      <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {data?.units?.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <MapPin className="w-4 h-4 inline mr-1" />
                  Unidade (opcional)
                </label>
                <Select
                  value={selection.unit_id}
                  onValueChange={(v) => setSelection({...selection, unit_id: v})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione sua unidade" />
                  </SelectTrigger>
                  <SelectContent>
                    {data?.units?.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <Button onClick={startQuestionnaire} className="w-full bg-teal-600 hover:bg-teal-700">
            Iniciar Avaliação
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>

          <p className="text-xs text-slate-500 text-center mt-4">
            Esta avaliação é anônima. Nenhum dado pessoal é coletado.
          </p>
        </div>
      </div>
    );
  }

  // Questions stage
  if (stage === 'questions') {
    const question = data?.questions?.[currentQuestion];
    const progress = ((currentQuestion + 1) / (data?.questions?.length || 1)) * 100;

    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
          <div className="max-w-2xl mx-auto px-4 py-3">
            <div className="flex justify-between items-center text-sm text-slate-600">
              <span>{data?.company?.name}</span>
              <span>Pergunta {currentQuestion + 1} de {data?.questions?.length}</span>
            </div>
            <Progress value={progress} className="h-2 mt-2" />
          </div>
        </header>

        <main className="max-w-2xl mx-auto px-4 py-8">
          <div className="bg-white rounded-xl shadow-lg p-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-8">
              {question?.text}
            </h2>

            <div className="space-y-3">
              {data?.options?.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleAnswer(option.value)}
                  disabled={submitting}
                  className={`w-full p-4 rounded-xl border-2 text-left transition-all hover:scale-[1.02] 
                    ${option.value === 0 ? 'border-green-200 bg-green-50 hover:border-green-400' : ''}
                    ${option.value === 1 ? 'border-green-100 bg-green-50/50 hover:border-green-300' : ''}
                    ${option.value === 2 ? 'border-yellow-200 bg-yellow-50 hover:border-yellow-400' : ''}
                    ${option.value === 3 ? 'border-orange-200 bg-orange-50 hover:border-orange-400' : ''}
                    ${option.value === 4 ? 'border-red-200 bg-red-50 hover:border-red-400' : ''}
                    disabled:opacity-50
                  `}
                >
                  <span className="font-medium">{option.label}</span>
                </button>
              ))}
            </div>

            {currentQuestion > 0 && (
              <button
                onClick={() => setCurrentQuestion(currentQuestion - 1)}
                className="mt-6 text-slate-500 hover:text-slate-700 flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </button>
            )}
          </div>
        </main>
      </div>
    );
  }

  // Success stage
  if (stage === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-teal-600 to-teal-700 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </div>
          
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Obrigado pela participação!
          </h1>
          <p className="text-slate-600 mb-8">
            Sua resposta foi registrada com sucesso de forma anônima.
          </p>

          <Button onClick={resetForm} className="w-full bg-teal-600 hover:bg-teal-700">
            <RotateCcw className="w-4 h-4 mr-2" />
            Próximo Colaborador
          </Button>

          <p className="text-xs text-slate-500 mt-6">
            {data?.company?.name} • {data?.campaign?.name}
          </p>
        </div>
      </div>
    );
  }

  return null;
}

export default NR1Kiosk;

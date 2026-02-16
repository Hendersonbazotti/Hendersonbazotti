import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import {
  Users, Building2, Clock, Heart, CheckCircle2, ChevronRight,
  ChevronLeft, Sparkles, ArrowRight, X, Rocket, Target, Shield
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const API = process.env.REACT_APP_BACKEND_URL;

const ONBOARDING_STEPS = [
  {
    id: 'welcome',
    title: 'Bem-vindo ao NR-1 SOCIAL!',
    description: 'Vamos configurar sua empresa em poucos passos',
    icon: Rocket,
    color: 'bg-gradient-to-br from-teal-500 to-emerald-600',
    content: 'welcome'
  },
  {
    id: 'sectors',
    title: 'Configure os Setores',
    description: 'Defina os setores da sua empresa para organizar seus colaboradores',
    icon: Building2,
    color: 'bg-gradient-to-br from-blue-500 to-indigo-600',
    content: 'sectors',
    route: '/empresa/colaboradores'
  },
  {
    id: 'shifts',
    title: 'Configure os Turnos',
    description: 'Defina os turnos de trabalho para melhor gestão de horários',
    icon: Clock,
    color: 'bg-gradient-to-br from-purple-500 to-pink-600',
    content: 'shifts',
    route: '/empresa/colaboradores'
  },
  {
    id: 'employees',
    title: 'Cadastre seus Colaboradores',
    description: 'Adicione os colaboradores que terão acesso à telemedicina',
    icon: Users,
    color: 'bg-gradient-to-br from-amber-500 to-orange-600',
    content: 'employees',
    route: '/empresa/colaboradores'
  },
  {
    id: 'telemedicine',
    title: 'Ative a Telemedicina',
    description: 'Configure o acesso dos colaboradores às consultas médicas 24/7',
    icon: Heart,
    color: 'bg-gradient-to-br from-rose-500 to-red-600',
    content: 'telemedicine',
    route: '/empresa/colaboradores'
  },
  {
    id: 'complete',
    title: 'Tudo Pronto!',
    description: 'Sua empresa está configurada e pronta para usar',
    icon: CheckCircle2,
    color: 'bg-gradient-to-br from-green-500 to-emerald-600',
    content: 'complete'
  }
];

function OnboardingWizard({ isOpen, onClose, companyId, onComplete }) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState({ sectors: 0, shifts: 0, employees: 0, telemedicine: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && companyId) {
      fetchProgress();
    }
  }, [isOpen, companyId]);

  const fetchProgress = async () => {
    setLoading(true);
    try {
      const [sectorsRes, shiftsRes, employeesRes] = await Promise.all([
        axios.get(`${API}/api/nr1/company/${companyId}/sectors-list`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { sectors: [] } })),
        axios.get(`${API}/api/nr1/company/${companyId}/shifts-list`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { shifts: [] } })),
        axios.get(`${API}/api/empresa/${companyId}/colaboradores/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { total: 0, por_tipo: {} } }))
      ]);

      const sectorsCount = sectorsRes.data?.sectors?.length || 0;
      const shiftsCount = shiftsRes.data?.shifts?.length || 0;
      const employeesCount = employeesRes.data?.total || 0;
      const telemedicineCount = employeesRes.data?.por_tipo?.com_telemedicina || 0;

      setProgress({
        sectors: sectorsCount >= 5 ? 100 : (sectorsCount / 5) * 100,
        shifts: shiftsCount >= 3 ? 100 : (shiftsCount / 3) * 100,
        employees: employeesCount >= 5 ? 100 : (employeesCount / 5) * 100,
        telemedicine: telemedicineCount > 0 ? 100 : 0
      });

      // Auto-advance to first incomplete step
      if (sectorsCount < 5) {
        setCurrentStep(1);
      } else if (shiftsCount < 3) {
        setCurrentStep(2);
      } else if (employeesCount < 5) {
        setCurrentStep(3);
      } else if (telemedicineCount === 0) {
        setCurrentStep(4);
      } else {
        setCurrentStep(5);
      }
    } catch (error) {
      console.error('Error fetching progress:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (currentStep < ONBOARDING_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleGoToStep = (route) => {
    onClose();
    navigate(route);
    toast.info('Complete esta etapa e volte ao dashboard para continuar o onboarding');
  };

  const handleComplete = () => {
    // Save onboarding completion to localStorage
    localStorage.setItem(`onboarding_complete_${companyId}`, 'true');
    onComplete?.();
    onClose();
    toast.success('Parabéns! Sua empresa está pronta para usar!');
  };

  const getOverallProgress = () => {
    const total = progress.sectors + progress.shifts + progress.employees + progress.telemedicine;
    return Math.round(total / 4);
  };

  const step = ONBOARDING_STEPS[currentStep];
  const StepIcon = step.icon;

  const renderStepContent = () => {
    switch (step.content) {
      case 'welcome':
        return (
          <div className="text-center py-8">
            <div className="w-24 h-24 mx-auto bg-gradient-to-br from-teal-500 to-emerald-600 rounded-full flex items-center justify-center mb-6 shadow-lg">
              <Rocket className="w-12 h-12 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-4">
              Vamos configurar sua empresa!
            </h3>
            <p className="text-slate-600 mb-8 max-w-md mx-auto">
              Em apenas 4 passos simples, você terá tudo pronto para usar a plataforma 
              NR-1 SOCIAL e oferecer telemedicina 24/7 aos seus colaboradores.
            </p>
            
            <div className="grid grid-cols-2 gap-4 max-w-lg mx-auto">
              <div className="bg-blue-50 p-4 rounded-xl">
                <Building2 className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-blue-900">Configurar Setores</p>
              </div>
              <div className="bg-purple-50 p-4 rounded-xl">
                <Clock className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-purple-900">Definir Turnos</p>
              </div>
              <div className="bg-amber-50 p-4 rounded-xl">
                <Users className="w-8 h-8 text-amber-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-amber-900">Cadastrar Colaboradores</p>
              </div>
              <div className="bg-rose-50 p-4 rounded-xl">
                <Heart className="w-8 h-8 text-rose-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-rose-900">Ativar Telemedicina</p>
              </div>
            </div>
          </div>
        );

      case 'sectors':
        return (
          <div className="py-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h4 className="font-semibold text-slate-900">Setores Cadastrados</h4>
                <p className="text-sm text-slate-500">Mínimo recomendado: 5 setores</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-blue-600">{Math.round(progress.sectors)}%</span>
              </div>
            </div>
            <Progress value={progress.sectors} className="h-3 mb-6" />
            
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6">
              <h5 className="font-medium text-blue-900 mb-2">Por que configurar setores?</h5>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Organizar colaboradores por área</li>
                <li>• Relatórios de risco psicossocial por setor</li>
                <li>• Identificar áreas que precisam de atenção</li>
              </ul>
            </div>
            
            <Button 
              onClick={() => handleGoToStep('/empresa/colaboradores')}
              className="w-full bg-blue-600 hover:bg-blue-700"
              data-testid="go-to-sectors"
            >
              <Building2 className="w-4 h-4 mr-2" />
              {progress.sectors >= 100 ? 'Revisar Setores' : 'Configurar Setores'}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        );

      case 'shifts':
        return (
          <div className="py-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h4 className="font-semibold text-slate-900">Turnos Configurados</h4>
                <p className="text-sm text-slate-500">Mínimo recomendado: 3 turnos</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-purple-600">{Math.round(progress.shifts)}%</span>
              </div>
            </div>
            <Progress value={progress.shifts} className="h-3 mb-6" />
            
            <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 mb-6">
              <h5 className="font-medium text-purple-900 mb-2">Por que definir turnos?</h5>
              <ul className="text-sm text-purple-700 space-y-1">
                <li>• Análise de risco por período de trabalho</li>
                <li>• Melhor organização da equipe</li>
                <li>• Campanhas de avaliação por turno</li>
              </ul>
            </div>
            
            <Button 
              onClick={() => handleGoToStep('/empresa/colaboradores')}
              className="w-full bg-purple-600 hover:bg-purple-700"
              data-testid="go-to-shifts"
            >
              <Clock className="w-4 h-4 mr-2" />
              {progress.shifts >= 100 ? 'Revisar Turnos' : 'Configurar Turnos'}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        );

      case 'employees':
        return (
          <div className="py-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h4 className="font-semibold text-slate-900">Colaboradores Cadastrados</h4>
                <p className="text-sm text-slate-500">Mínimo recomendado: 5 colaboradores</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-amber-600">{Math.round(progress.employees)}%</span>
              </div>
            </div>
            <Progress value={progress.employees} className="h-3 mb-6" />
            
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 mb-6">
              <h5 className="font-medium text-amber-900 mb-2">Dicas para cadastro</h5>
              <ul className="text-sm text-amber-700 space-y-1">
                <li>• Você pode importar via CSV</li>
                <li>• Dados completos são necessários para telemedicina</li>
                <li>• Selecione o setor e turno de cada colaborador</li>
              </ul>
            </div>
            
            <Button 
              onClick={() => handleGoToStep('/empresa/colaboradores')}
              className="w-full bg-amber-600 hover:bg-amber-700"
              data-testid="go-to-employees"
            >
              <Users className="w-4 h-4 mr-2" />
              {progress.employees >= 100 ? 'Gerenciar Colaboradores' : 'Cadastrar Colaboradores'}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        );

      case 'telemedicine':
        return (
          <div className="py-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h4 className="font-semibold text-slate-900">Telemedicina Ativada</h4>
                <p className="text-sm text-slate-500">Colaboradores com acesso médico</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-rose-600">{Math.round(progress.telemedicine)}%</span>
              </div>
            </div>
            <Progress value={progress.telemedicine} className="h-3 mb-6" />
            
            <div className="bg-rose-50 border border-rose-100 rounded-xl p-4 mb-6">
              <h5 className="font-medium text-rose-900 mb-2">Benefícios da Telemedicina</h5>
              <ul className="text-sm text-rose-700 space-y-1">
                <li>• Consultas médicas 24/7 por vídeo</li>
                <li>• Clínico geral, pediatra e psicólogo</li>
                <li>• Receitas digitais com QR Code</li>
                <li>• Sem necessidade de agendamento</li>
              </ul>
            </div>
            
            <Button 
              onClick={() => handleGoToStep('/empresa/colaboradores')}
              className="w-full bg-rose-600 hover:bg-rose-700"
              data-testid="go-to-telemedicine"
            >
              <Heart className="w-4 h-4 mr-2" />
              {progress.telemedicine >= 100 ? 'Gerenciar Telemedicina' : 'Ativar Telemedicina'}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        );

      case 'complete':
        return (
          <div className="text-center py-8">
            <div className="w-24 h-24 mx-auto bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mb-6 shadow-lg animate-bounce">
              <CheckCircle2 className="w-12 h-12 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-4">
              Parabéns! 🎉
            </h3>
            <p className="text-slate-600 mb-8 max-w-md mx-auto">
              Sua empresa está configurada e pronta para usar todos os recursos 
              da plataforma NR-1 SOCIAL!
            </p>
            
            <div className="bg-green-50 border border-green-200 rounded-xl p-6 mb-6 max-w-md mx-auto">
              <h5 className="font-semibold text-green-900 mb-3">O que você pode fazer agora:</h5>
              <ul className="text-sm text-green-700 space-y-2 text-left">
                <li className="flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Criar campanhas de avaliação NR-1
                </li>
                <li className="flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  Monitorar o canal de denúncias
                </li>
                <li className="flex items-center gap-2">
                  <Heart className="w-4 h-4" />
                  Acompanhar uso da telemedicina
                </li>
              </ul>
            </div>
            
            <Button 
              onClick={handleComplete}
              className="w-full max-w-md bg-green-600 hover:bg-green-700"
              data-testid="complete-onboarding"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Começar a Usar
            </Button>
          </div>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden" data-testid="onboarding-wizard">
        {/* Header with Progress */}
        <div className={`${step.color} text-white p-6`}>
          <div className="flex items-center justify-between mb-4">
            <DialogTitle className="text-xl font-bold flex items-center gap-3">
              <div className="bg-white/20 p-2 rounded-lg">
                <StepIcon className="w-6 h-6" />
              </div>
              {step.title}
            </DialogTitle>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-white/80">{step.description}</p>
          
          {/* Progress Dots */}
          <div className="flex items-center justify-center gap-2 mt-6">
            {ONBOARDING_STEPS.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setCurrentStep(idx)}
                className={`w-3 h-3 rounded-full transition-all ${
                  idx === currentStep 
                    ? 'bg-white w-8' 
                    : idx < currentStep 
                      ? 'bg-white/80' 
                      : 'bg-white/30'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Overall Progress */}
          {currentStep > 0 && currentStep < ONBOARDING_STEPS.length - 1 && (
            <div className="mb-6 bg-slate-50 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-700">Progresso Geral</span>
                <span className="text-sm font-bold text-teal-600">{getOverallProgress()}%</span>
              </div>
              <Progress value={getOverallProgress()} className="h-2" />
            </div>
          )}

          {renderStepContent()}
        </div>

        {/* Footer Navigation */}
        <div className="border-t border-slate-200 p-4 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              onClick={handlePrev}
              disabled={currentStep === 0}
              data-testid="prev-step"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Voltar
            </Button>
            
            {currentStep > 0 && currentStep < ONBOARDING_STEPS.length - 1 && (
              <Button
                variant="ghost"
                className="text-slate-500 hover:text-slate-700"
                onClick={() => {
                  localStorage.setItem(`onboarding_complete_${companyId}`, 'skipped');
                  onClose();
                  toast.info('Você pode retomar a configuração a qualquer momento pelo menu');
                }}
                data-testid="skip-onboarding"
              >
                Configurar Depois
              </Button>
            )}
          </div>
          
          {currentStep < ONBOARDING_STEPS.length - 1 ? (
            <Button
              onClick={handleNext}
              data-testid="next-step"
            >
              Próximo
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              onClick={onClose}
              data-testid="close-wizard"
            >
              Fechar
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default OnboardingWizard;

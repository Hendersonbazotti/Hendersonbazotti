import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Play, CheckCircle2, Circle, Lock, Clock, Trophy, Award, 
  ChevronRight, BookOpen, FileQuestion, ArrowLeft, Loader2,
  GraduationCap, Target, Video, Star, Download
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

// Demo training modules data
const DEMO_MODULES = [
  {
    id: 'mod-1',
    order: 1,
    title: 'Introdução à NR-1 e Riscos Psicossociais',
    description: 'Entenda os fundamentos da NR-1 e a importância da gestão de riscos psicossociais no ambiente de trabalho.',
    duration_minutes: 45,
    videos: [
      { id: 'v1-1', order: 1, title: 'O que é a NR-1?', duration_minutes: 12, completed: false },
      { id: 'v1-2', order: 2, title: 'Riscos Psicossociais: Conceitos', duration_minutes: 15, completed: false },
      { id: 'v1-3', order: 3, title: 'Impactos na Saúde do Trabalhador', duration_minutes: 18, completed: false }
    ],
    quiz: {
      questions: [
        { id: 'q1', question: 'Qual o principal objetivo da NR-1?', options: ['Aumentar produtividade', 'Estabelecer diretrizes de segurança e saúde', 'Reduzir custos', 'Contratar mais funcionários'], correct_index: 1 },
        { id: 'q2', question: 'Riscos psicossociais estão relacionados a:', options: ['Apenas acidentes físicos', 'Fatores organizacionais e interpessoais', 'Equipamentos defeituosos', 'Falta de treinamento técnico'], correct_index: 1 },
        { id: 'q3', question: 'Quem é responsável pela gestão de riscos psicossociais?', options: ['Apenas o RH', 'Apenas o médico do trabalho', 'A empresa como um todo', 'Apenas os funcionários'], correct_index: 2 }
      ],
      passing_score: 70
    },
    is_active: true
  },
  {
    id: 'mod-2',
    order: 2,
    title: 'Identificação de Fatores de Risco',
    description: 'Aprenda a identificar os principais fatores de risco psicossocial no ambiente de trabalho.',
    duration_minutes: 60,
    videos: [
      { id: 'v2-1', order: 1, title: 'Fatores Organizacionais', duration_minutes: 20, completed: false },
      { id: 'v2-2', order: 2, title: 'Fatores Relacionais', duration_minutes: 20, completed: false },
      { id: 'v2-3', order: 3, title: 'Fatores Individuais', duration_minutes: 20, completed: false }
    ],
    quiz: {
      questions: [
        { id: 'q1', question: 'Qual é um exemplo de fator organizacional?', options: ['Conflitos entre colegas', 'Carga de trabalho excessiva', 'Problemas pessoais', 'Falta de habilidades'], correct_index: 1 },
        { id: 'q2', question: 'Assédio moral é classificado como:', options: ['Fator organizacional', 'Fator relacional', 'Fator individual', 'Fator técnico'], correct_index: 1 }
      ],
      passing_score: 70
    },
    is_active: true
  },
  {
    id: 'mod-3',
    order: 3,
    title: 'Avaliação e Diagnóstico',
    description: 'Metodologias e ferramentas para avaliação de riscos psicossociais.',
    duration_minutes: 50,
    videos: [
      { id: 'v3-1', order: 1, title: 'Instrumentos de Avaliação', duration_minutes: 25, completed: false },
      { id: 'v3-2', order: 2, title: 'Análise de Resultados', duration_minutes: 25, completed: false }
    ],
    quiz: {
      questions: [
        { id: 'q1', question: 'Qual a frequência recomendada para avaliações?', options: ['Mensal', 'Trimestral', 'Anual', 'A cada 5 anos'], correct_index: 2 }
      ],
      passing_score: 70
    },
    is_active: true
  },
  {
    id: 'mod-4',
    order: 4,
    title: 'Plano de Ação e Intervenções',
    description: 'Como elaborar e implementar planos de ação efetivos.',
    duration_minutes: 55,
    videos: [
      { id: 'v4-1', order: 1, title: 'Elaboração do Plano de Ação', duration_minutes: 20, completed: false },
      { id: 'v4-2', order: 2, title: 'Tipos de Intervenção', duration_minutes: 20, completed: false },
      { id: 'v4-3', order: 3, title: 'Monitoramento e Ajustes', duration_minutes: 15, completed: false }
    ],
    quiz: {
      questions: [
        { id: 'q1', question: 'O plano de ação deve ser:', options: ['Genérico para todas empresas', 'Específico para cada contexto', 'Copiado de outras empresas', 'Feito apenas pelo RH'], correct_index: 1 }
      ],
      passing_score: 70
    },
    is_active: true
  },
  {
    id: 'mod-5',
    order: 5,
    title: 'Documentação e Compliance',
    description: 'Requisitos legais e documentação necessária para conformidade.',
    duration_minutes: 40,
    videos: [
      { id: 'v5-1', order: 1, title: 'Documentação Obrigatória', duration_minutes: 20, completed: false },
      { id: 'v5-2', order: 2, title: 'Auditorias e Fiscalização', duration_minutes: 20, completed: false }
    ],
    quiz: {
      questions: [
        { id: 'q1', question: 'A documentação NR-1 deve ser mantida por:', options: ['1 ano', '5 anos', '20 anos', 'Indefinidamente'], correct_index: 2 }
      ],
      passing_score: 70
    },
    is_active: true
  }
];

export default function TrilhaTreinamentosPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [modules, setModules] = useState([]);
  const [progress, setProgress] = useState({});
  const [certificates, setCertificates] = useState([]);
  const [selectedModule, setSelectedModule] = useState(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [currentVideo, setCurrentVideo] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (token && tenantId) {
      loadData();
    }
  }, [token, tenantId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [modulesRes, progressRes, certsRes] = await Promise.all([
        axios.get(`${API}/api/v2/training/modules`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { modules: [] } })),
        axios.get(`${API}/api/v2/training/progress/${tenantId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { progress: {} } })),
        axios.get(`${API}/api/v2/training/certificates/${tenantId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { certificates: [] } }))
      ]);

      // Use API data or demo data
      const modulesData = modulesRes.data?.modules?.length > 0 ? modulesRes.data.modules : DEMO_MODULES;
      setModules(modulesData);
      setProgress(progressRes.data?.progress || {});
      setCertificates(certsRes.data?.certificates || []);
    } catch (error) {
      console.error('Error loading data:', error);
      setModules(DEMO_MODULES);
    } finally {
      setLoading(false);
    }
  };

  const getModuleProgress = (moduleId) => {
    const moduleProgress = progress[moduleId] || {};
    const module = modules.find(m => m.id === moduleId);
    if (!module) return { videosCompleted: 0, totalVideos: 0, percentage: 0, quizPassed: false };
    
    const videosCompleted = moduleProgress.videos_completed?.length || 0;
    const totalVideos = module.videos?.length || 0;
    const percentage = totalVideos > 0 ? Math.round((videosCompleted / totalVideos) * 100) : 0;
    
    return {
      videosCompleted,
      totalVideos,
      percentage,
      quizPassed: moduleProgress.quiz_passed || false,
      completed: moduleProgress.completed || false
    };
  };

  const isModuleUnlocked = (moduleIndex) => {
    if (moduleIndex === 0) return true;
    const prevModule = modules[moduleIndex - 1];
    const prevProgress = getModuleProgress(prevModule.id);
    return prevProgress.completed;
  };

  const handleWatchVideo = (module, video) => {
    setSelectedModule(module);
    setCurrentVideo(video);
    setShowVideoModal(true);
  };

  const handleCompleteVideo = async (videoId) => {
    try {
      await axios.post(`${API}/api/training/progress/video`, {
        module_id: selectedModule.id,
        video_id: videoId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Vídeo concluído!');
      loadData();
    } catch (error) {
      // Demo mode - update locally
      const moduleProgress = progress[selectedModule.id] || { videos_completed: [] };
      if (!moduleProgress.videos_completed.includes(videoId)) {
        moduleProgress.videos_completed.push(videoId);
        setProgress({ ...progress, [selectedModule.id]: moduleProgress });
        toast.success('Vídeo concluído!');
      }
    }
    setShowVideoModal(false);
  };

  const handleStartQuiz = (module) => {
    setSelectedModule(module);
    setQuizAnswers({});
    setQuizResult(null);
    setShowQuizModal(true);
  };

  const handleSubmitQuiz = async () => {
    if (!selectedModule?.quiz) return;
    
    setSubmittingQuiz(true);
    const questions = selectedModule.quiz.questions;
    let correctCount = 0;
    
    questions.forEach((q, idx) => {
      if (quizAnswers[q.id] === q.correct_index) {
        correctCount++;
      }
    });
    
    const score = Math.round((correctCount / questions.length) * 100);
    const passed = score >= selectedModule.quiz.passing_score;
    
    try {
      const response = await axios.post(`${API}/api/training/progress/quiz`, {
        module_id: selectedModule.id,
        answers: quizAnswers,
        score,
        passed
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setQuizResult({ score, passed, certificate: response.data?.certificate });
    } catch (error) {
      // Demo mode
      setQuizResult({ score, passed });
    }
    
    setSubmittingQuiz(false);
    
    if (passed) {
      toast.success(`Parabéns! Você passou com ${score}%!`);
      loadData();
    } else {
      toast.error(`Você obteve ${score}%. Mínimo necessário: ${selectedModule.quiz.passing_score}%`);
    }
  };

  const getTotalProgress = () => {
    const completedModules = modules.filter(m => getModuleProgress(m.id).completed).length;
    return Math.round((completedModules / modules.length) * 100);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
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
                <GraduationCap className="h-6 w-6 text-amber-400" />
                Trilha de Capacitação NR-1
              </h1>
              <p className="text-slate-400 text-sm">
                Complete os módulos para obter seu certificado
              </p>
            </div>
          </div>
          {certificates.length > 0 && (
            <Button className="bg-amber-600 hover:bg-amber-700">
              <Award className="h-4 w-4 mr-2" />
              {certificates.length} Certificado(s)
            </Button>
          )}
        </div>

        {/* Overall Progress */}
        <Card className="bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-amber-500/30 mb-8">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <div className="bg-amber-500/20 p-3 rounded-lg">
                  <Trophy className="h-6 w-6 text-amber-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Seu Progresso</h2>
                  <p className="text-amber-300 text-sm">
                    {modules.filter(m => getModuleProgress(m.id).completed).length} de {modules.length} módulos concluídos
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-white">{getTotalProgress()}%</p>
                <p className="text-amber-300 text-sm">completo</p>
              </div>
            </div>
            <Progress value={getTotalProgress()} className="h-3 bg-amber-900/50" />
          </CardContent>
        </Card>

        {/* Modules List */}
        <div className="space-y-4">
          {modules.map((module, index) => {
            const moduleProgress = getModuleProgress(module.id);
            const unlocked = isModuleUnlocked(index);
            
            return (
              <Card 
                key={module.id} 
                className={`${unlocked ? 'bg-slate-800 hover:bg-slate-800/80' : 'bg-slate-800/50 opacity-60'} border-slate-700 transition-all`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    {/* Module Number */}
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      moduleProgress.completed ? 'bg-green-500/20 text-green-400' :
                      unlocked ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-700 text-slate-500'
                    }`}>
                      {moduleProgress.completed ? (
                        <CheckCircle2 className="h-6 w-6" />
                      ) : unlocked ? (
                        <span className="text-xl font-bold">{index + 1}</span>
                      ) : (
                        <Lock className="h-5 w-5" />
                      )}
                    </div>
                    
                    {/* Module Info */}
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-white mb-1">
                            {module.title}
                          </h3>
                          <p className="text-slate-400 text-sm mb-3">
                            {module.description}
                          </p>
                          <div className="flex items-center gap-4 text-sm">
                            <span className="flex items-center gap-1 text-slate-400">
                              <Video className="h-4 w-4" />
                              {module.videos?.length || 0} vídeos
                            </span>
                            <span className="flex items-center gap-1 text-slate-400">
                              <Clock className="h-4 w-4" />
                              {module.duration_minutes} min
                            </span>
                            <span className="flex items-center gap-1 text-slate-400">
                              <FileQuestion className="h-4 w-4" />
                              Quiz ({module.quiz?.questions?.length || 0} questões)
                            </span>
                          </div>
                        </div>
                        
                        {moduleProgress.completed && (
                          <Badge className="bg-green-600">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Concluído
                          </Badge>
                        )}
                      </div>
                      
                      {/* Progress Bar */}
                      {unlocked && !moduleProgress.completed && (
                        <div className="mt-4">
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-slate-400">Progresso do módulo</span>
                            <span className="text-white">{moduleProgress.percentage}%</span>
                          </div>
                          <Progress value={moduleProgress.percentage} className="h-2" />
                        </div>
                      )}
                      
                      {/* Videos and Quiz */}
                      {unlocked && (
                        <div className="mt-4 pt-4 border-t border-slate-700">
                          <div className="grid md:grid-cols-2 gap-4">
                            {/* Videos */}
                            <div>
                              <h4 className="text-sm font-medium text-slate-300 mb-2">Vídeos</h4>
                              <div className="space-y-2">
                                {module.videos?.map((video, vIdx) => {
                                  const isVideoCompleted = progress[module.id]?.videos_completed?.includes(video.id);
                                  return (
                                    <button
                                      key={video.id}
                                      onClick={() => handleWatchVideo(module, video)}
                                      className="w-full flex items-center gap-2 p-2 rounded-lg bg-slate-900/50 hover:bg-slate-900 transition-colors text-left"
                                    >
                                      {isVideoCompleted ? (
                                        <CheckCircle2 className="h-4 w-4 text-green-400 flex-shrink-0" />
                                      ) : (
                                        <Play className="h-4 w-4 text-amber-400 flex-shrink-0" />
                                      )}
                                      <span className={`text-sm flex-1 ${isVideoCompleted ? 'text-slate-400' : 'text-white'}`}>
                                        {video.title}
                                      </span>
                                      <span className="text-xs text-slate-500">
                                        {video.duration_minutes}min
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                            
                            {/* Quiz */}
                            <div>
                              <h4 className="text-sm font-medium text-slate-300 mb-2">Avaliação</h4>
                              <div className="p-4 rounded-lg bg-slate-900/50">
                                {moduleProgress.quizPassed ? (
                                  <div className="flex items-center gap-3">
                                    <div className="bg-green-500/20 p-2 rounded-lg">
                                      <Trophy className="h-5 w-5 text-green-400" />
                                    </div>
                                    <div>
                                      <p className="text-green-400 font-medium">Quiz Aprovado!</p>
                                      <p className="text-slate-400 text-sm">Módulo concluído com sucesso</p>
                                    </div>
                                  </div>
                                ) : moduleProgress.percentage === 100 ? (
                                  <Button 
                                    onClick={() => handleStartQuiz(module)}
                                    className="w-full bg-amber-600 hover:bg-amber-700"
                                  >
                                    <FileQuestion className="h-4 w-4 mr-2" />
                                    Fazer Quiz
                                  </Button>
                                ) : (
                                  <div className="text-center">
                                    <Lock className="h-8 w-8 text-slate-600 mx-auto mb-2" />
                                    <p className="text-slate-400 text-sm">
                                      Complete todos os vídeos para liberar o quiz
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Video Modal */}
        <Dialog open={showVideoModal} onOpenChange={setShowVideoModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-4xl">
            <DialogHeader>
              <DialogTitle className="text-white">{currentVideo?.title}</DialogTitle>
              <DialogDescription className="text-slate-400">
                {selectedModule?.title}
              </DialogDescription>
            </DialogHeader>
            <div className="aspect-video bg-slate-900 rounded-lg flex items-center justify-center">
              <div className="text-center">
                <Play className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">Player de vídeo</p>
                <p className="text-slate-500 text-sm">Duração: {currentVideo?.duration_minutes} minutos</p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowVideoModal(false)} className="border-slate-600 text-white">
                Fechar
              </Button>
              <Button 
                onClick={() => handleCompleteVideo(currentVideo?.id)}
                className="bg-green-600 hover:bg-green-700"
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Marcar como Assistido
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Quiz Modal */}
        <Dialog open={showQuizModal} onOpenChange={setShowQuizModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-white">
                Quiz: {selectedModule?.title}
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Responda corretamente pelo menos {selectedModule?.quiz?.passing_score}% das questões para passar.
              </DialogDescription>
            </DialogHeader>
            
            {!quizResult ? (
              <>
                <div className="space-y-6 py-4">
                  {selectedModule?.quiz?.questions?.map((question, qIdx) => (
                    <div key={question.id} className="space-y-3">
                      <p className="text-white font-medium">
                        {qIdx + 1}. {question.question}
                      </p>
                      <RadioGroup
                        value={quizAnswers[question.id]?.toString()}
                        onValueChange={(value) => setQuizAnswers({ ...quizAnswers, [question.id]: parseInt(value) })}
                      >
                        {question.options.map((option, oIdx) => (
                          <div key={oIdx} className="flex items-center space-x-2">
                            <RadioGroupItem 
                              value={oIdx.toString()} 
                              id={`${question.id}-${oIdx}`}
                              className="border-slate-500 text-teal-400"
                            />
                            <Label 
                              htmlFor={`${question.id}-${oIdx}`}
                              className="text-slate-300 cursor-pointer"
                            >
                              {option}
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </div>
                  ))}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowQuizModal(false)} className="border-slate-600 text-white">
                    Cancelar
                  </Button>
                  <Button 
                    onClick={handleSubmitQuiz}
                    disabled={submittingQuiz || Object.keys(quizAnswers).length < (selectedModule?.quiz?.questions?.length || 0)}
                    className="bg-teal-600 hover:bg-teal-700"
                  >
                    {submittingQuiz ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Target className="h-4 w-4 mr-2" />
                    )}
                    Enviar Respostas
                  </Button>
                </DialogFooter>
              </>
            ) : (
              <div className="py-8 text-center">
                {quizResult.passed ? (
                  <>
                    <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Trophy className="h-10 w-10 text-green-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-green-400 mb-2">Parabéns!</h3>
                    <p className="text-slate-300 mb-4">
                      Você obteve <span className="font-bold text-white">{quizResult.score}%</span> de acertos!
                    </p>
                    <p className="text-slate-400 text-sm mb-6">
                      Módulo concluído com sucesso. Seu certificado foi gerado.
                    </p>
                    <Button onClick={() => { setShowQuizModal(false); loadData(); }} className="bg-green-600 hover:bg-green-700">
                      <Award className="h-4 w-4 mr-2" />
                      Continuar
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Target className="h-10 w-10 text-red-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-red-400 mb-2">Tente Novamente</h3>
                    <p className="text-slate-300 mb-4">
                      Você obteve <span className="font-bold text-white">{quizResult.score}%</span> de acertos.
                    </p>
                    <p className="text-slate-400 text-sm mb-6">
                      É necessário {selectedModule?.quiz?.passing_score}% para passar. Revise o conteúdo e tente novamente.
                    </p>
                    <div className="flex gap-3 justify-center">
                      <Button variant="outline" onClick={() => setShowQuizModal(false)} className="border-slate-600 text-white">
                        Revisar Vídeos
                      </Button>
                      <Button onClick={() => { setQuizAnswers({}); setQuizResult(null); }} className="bg-amber-600 hover:bg-amber-700">
                        Tentar Novamente
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

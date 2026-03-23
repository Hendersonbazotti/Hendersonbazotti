import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import {
  Play, CheckCircle, Clock, Users, MapPin, Calendar, Award,
  ChevronRight, Video, FileQuestion, AlertCircle, RefreshCw,
  Download, Trophy, BookOpen, Timer, Coffee, Target
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";

const API = process.env.REACT_APP_BACKEND_URL;

function TreinamentoGestoresPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [treinamentoInfo, setTreinamentoInfo] = useState(null);
  const [videos, setVideos] = useState([]);
  const [gestores, setGestores] = useState([]);
  const [questoes, setQuestoes] = useState([]);
  const [selectedGestor, setSelectedGestor] = useState(null);
  const [progress, setProgress] = useState({});
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [currentVideoPlaying, setCurrentVideoPlaying] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [infoRes, videosRes, gestoresRes, questoesRes] = await Promise.all([
        axios.get(`${API}/api/treinamento-gestores/info`),
        axios.get(`${API}/api/treinamento-gestores/videos`),
        axios.get(`${API}/api/treinamento-gestores/gestores`),
        axios.get(`${API}/api/treinamento-gestores/questoes`)
      ]);

      setTreinamentoInfo(infoRes.data);
      setVideos(videosRes.data);
      setGestores(gestoresRes.data);
      setQuestoes(questoesRes.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados do treinamento');
    } finally {
      setLoading(false);
    }
  };

  const handleVideoWatched = async (gestorId, videoId) => {
    try {
      await axios.post(`${API}/api/treinamento-gestores/progress/video`, {
        gestor_id: gestorId,
        video_id: videoId
      });

      // Atualizar estado local
      setGestores(prev => prev.map(g => {
        if (g.id === gestorId) {
          const newWatched = [...(g.progresso?.videos_watched || [])];
          if (!newWatched.includes(videoId)) {
            newWatched.push(videoId);
          }
          return {
            ...g,
            progresso: {
              ...g.progresso,
              videos_watched: newWatched
            }
          };
        }
        return g;
      }));

      toast.success('Vídeo marcado como assistido!');
    } catch (error) {
      toast.error('Erro ao registrar progresso');
    }
  };

  const handleSubmitQuiz = async () => {
    if (!selectedGestor) return;

    // Verificar se todas as questões foram respondidas
    if (Object.keys(quizAnswers).length < questoes.length) {
      toast.error('Por favor, responda todas as questões antes de enviar.');
      return;
    }

    setSubmitting(true);
    try {
      const answers = Object.entries(quizAnswers).map(([qId, answer]) => ({
        question_id: qId,
        answer: answer
      }));

      const response = await axios.post(`${API}/api/treinamento-gestores/quiz/submit`, {
        gestor_id: selectedGestor.id,
        answers
      });

      setQuizResult(response.data);
      setShowQuiz(false);
      setShowResultModal(true);

      // Atualizar lista de gestores
      fetchData();
    } catch (error) {
      toast.error('Erro ao enviar quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetQuiz = async (gestorId) => {
    try {
      await axios.post(`${API}/api/treinamento-gestores/reset/${gestorId}`);
      toast.success('Quiz resetado. O gestor pode tentar novamente.');
      fetchData();
    } catch (error) {
      toast.error('Erro ao resetar quiz');
    }
  };

  const getGestorProgress = (gestor) => {
    const watched = gestor.progresso?.videos_watched?.length || 0;
    return Math.round((watched / videos.length) * 100);
  };

  const canTakeQuiz = (gestor) => {
    const watched = gestor.progresso?.videos_watched?.length || 0;
    return watched >= videos.length;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-600 to-green-600 rounded-2xl p-6 text-white shadow-xl">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold mb-2 flex items-center gap-3">
                <BookOpen className="h-8 w-8" />
                {treinamentoInfo?.titulo}
              </h1>
              <p className="text-white/80 mb-4">{treinamentoInfo?.descricao}</p>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                <div className="bg-white/10 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-white/70 text-sm mb-1">
                    <MapPin className="h-4 w-4" />
                    Local
                  </div>
                  <p className="font-medium text-sm">{treinamentoInfo?.local}</p>
                </div>
                <div className="bg-white/10 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-white/70 text-sm mb-1">
                    <Calendar className="h-4 w-4" />
                    Data
                  </div>
                  <p className="font-medium">{treinamentoInfo?.data}</p>
                </div>
                <div className="bg-white/10 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-white/70 text-sm mb-1">
                    <Clock className="h-4 w-4" />
                    Horário
                  </div>
                  <p className="font-medium">{treinamentoInfo?.horario_inicio} - {treinamentoInfo?.horario_fim}</p>
                </div>
                <div className="bg-white/10 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-white/70 text-sm mb-1">
                    <Timer className="h-4 w-4" />
                    Carga Horária
                  </div>
                  <p className="font-medium">{treinamentoInfo?.carga_horaria}</p>
                </div>
              </div>
            </div>
            
            <div className="hidden md:block">
              <div className="bg-white/10 rounded-xl p-4 text-center">
                <Coffee className="h-8 w-8 mx-auto mb-2" />
                <p className="text-sm font-medium">Pausa</p>
                <p className="text-xs text-white/70">{treinamentoInfo?.pausa}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Estrutura do Treinamento */}
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Target className="h-5 w-5 text-amber-400" />
              Estrutura do Treinamento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-700/50 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="h-10 w-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                    <Video className="h-5 w-5 text-blue-400" />
                  </div>
                  <div>
                    <p className="font-medium text-white">8 Vídeos</p>
                    <p className="text-sm text-slate-400">30 min cada = 4 horas</p>
                  </div>
                </div>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="h-10 w-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                    <Coffee className="h-5 w-5 text-amber-400" />
                  </div>
                  <div>
                    <p className="font-medium text-white">Pausa de 20 min</p>
                    <p className="text-sm text-slate-400">Após 2 horas (4 vídeos)</p>
                  </div>
                </div>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="h-10 w-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                    <FileQuestion className="h-5 w-5 text-green-400" />
                  </div>
                  <div>
                    <p className="font-medium text-white">20 Questões</p>
                    <p className="text-sm text-slate-400">Mínimo 14 acertos (70%)</p>
                  </div>
                </div>
              </div>
            </div>
            
            <Alert className="mt-4 bg-amber-500/10 border-amber-500/30">
              <AlertCircle className="h-4 w-4 text-amber-400" />
              <AlertTitle className="text-amber-400">Regras de Aprovação</AlertTitle>
              <AlertDescription className="text-slate-300">
                Cada questão vale 0,5 pontos. Para ser aprovado, é necessário acertar no mínimo 14 questões (7 pontos).
                Quem não atingir a pontuação mínima deverá fazer reciclagem. Aprovados recebem certificado no Portal do Colaborador.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        {/* Lista de Gestores */}
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Users className="h-5 w-5 text-teal-400" />
              Gestores Participantes ({gestores.length})
            </CardTitle>
            <CardDescription className="text-slate-400">
              Gestores da LAR que participarão do treinamento NR-1
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {gestores.map((gestor, idx) => (
                <div 
                  key={gestor.id || idx}
                  className="bg-slate-700/50 rounded-lg p-4 hover:bg-slate-700/70 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 bg-gradient-to-br from-teal-500 to-green-500 rounded-full flex items-center justify-center text-white font-bold">
                        {gestor.nome?.charAt(0) || 'G'}
                      </div>
                      <div>
                        <p className="font-medium text-white">{gestor.nome}</p>
                        <p className="text-sm text-slate-400">{gestor.cargo} - {gestor.setor}</p>
                        <p className="text-xs text-slate-500">{gestor.email}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      {/* Progresso */}
                      <div className="text-right">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm text-slate-400">Progresso:</span>
                          <span className="text-white font-medium">{getGestorProgress(gestor)}%</span>
                        </div>
                        <Progress value={getGestorProgress(gestor)} className="w-32 h-2" />
                      </div>
                      
                      {/* Status/Ações */}
                      <div className="flex items-center gap-2">
                        {gestor.progresso?.certified ? (
                          <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                            <Award className="h-3 w-3 mr-1" />
                            Certificado
                          </Badge>
                        ) : gestor.progresso?.quiz_completed && !gestor.progresso?.quiz_passed ? (
                          <div className="flex items-center gap-2">
                            <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
                              Reciclagem
                            </Badge>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleResetQuiz(gestor.id)}
                              className="border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                            >
                              <RefreshCw className="h-3 w-3 mr-1" />
                              Resetar
                            </Button>
                          </div>
                        ) : canTakeQuiz(gestor) && !gestor.progresso?.quiz_completed ? (
                          <Button 
                            size="sm"
                            onClick={() => {
                              setSelectedGestor(gestor);
                              setQuizAnswers({});
                              setShowQuiz(true);
                            }}
                            className="bg-teal-600 hover:bg-teal-700"
                          >
                            <FileQuestion className="h-4 w-4 mr-1" />
                            Fazer Quiz
                          </Button>
                        ) : (
                          <Badge className="bg-slate-600/50 text-slate-400 border-slate-500/30">
                            Em andamento
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Lista de Vídeos */}
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Video className="h-5 w-5 text-blue-400" />
              Conteúdo do Treinamento - 8 Vídeos (4 horas)
            </CardTitle>
            <CardDescription className="text-slate-400">
              Assista todos os vídeos na ordem para liberar o quiz de avaliação
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {videos.map((video, idx) => (
                <React.Fragment key={video.id}>
                  {/* Indicador de pausa após vídeo 4 */}
                  {idx === 4 && (
                    <div className="flex items-center justify-center py-4">
                      <div className="flex items-center gap-3 bg-amber-500/10 text-amber-400 px-6 py-3 rounded-full border border-amber-500/30">
                        <Coffee className="h-5 w-5" />
                        <span className="font-medium">Pausa de 20 minutos (10:00 - 10:20)</span>
                      </div>
                    </div>
                  )}
                  
                  <div className="bg-slate-700/30 rounded-xl overflow-hidden hover:bg-slate-700/50 transition-colors">
                    <div className="flex">
                      {/* Thumbnail */}
                      <div className="relative w-48 h-28 flex-shrink-0">
                        <img 
                          src={video.thumbnail} 
                          alt={video.titulo}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <div className="h-12 w-12 bg-white/20 backdrop-blur rounded-full flex items-center justify-center">
                            <Play className="h-6 w-6 text-white ml-1" />
                          </div>
                        </div>
                        <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                          {video.duracao}
                        </div>
                      </div>
                      
                      {/* Info */}
                      <div className="flex-1 p-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="outline" className="text-xs border-blue-500/30 text-blue-400">
                                Vídeo {video.ordem}
                              </Badge>
                            </div>
                            <h3 className="font-medium text-white mb-1">{video.titulo}</h3>
                            <p className="text-sm text-slate-400">{video.descricao}</p>
                          </div>
                          
                          {/* Botão de ação */}
                          <div className="flex items-center gap-2">
                            {selectedGestor && (
                              <>
                                {selectedGestor.progresso?.videos_watched?.includes(video.id) ? (
                                  <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                                    <CheckCircle className="h-3 w-3 mr-1" />
                                    Assistido
                                  </Badge>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleVideoWatched(selectedGestor.id, video.id)}
                                    className="border-teal-500/30 text-teal-400 hover:bg-teal-500/10"
                                  >
                                    <CheckCircle className="h-4 w-4 mr-1" />
                                    Marcar como Assistido
                                  </Button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </React.Fragment>
              ))}
            </div>
            
            {!selectedGestor && (
              <Alert className="mt-4 bg-blue-500/10 border-blue-500/30">
                <AlertCircle className="h-4 w-4 text-blue-400" />
                <AlertDescription className="text-slate-300">
                  Selecione um gestor na lista acima para marcar os vídeos como assistidos e liberar o quiz.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Seletor de Gestor para marcar progresso */}
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white text-lg">Selecionar Gestor para Acompanhamento</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {gestores.map((g, idx) => (
                <Button
                  key={g.id || idx}
                  variant={selectedGestor?.id === g.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedGestor(g)}
                  className={selectedGestor?.id === g.id 
                    ? "bg-teal-600 hover:bg-teal-700" 
                    : "border-slate-600 text-slate-300 hover:bg-slate-700"
                  }
                >
                  {g.nome?.split(' ')[0]}
                  {g.progresso?.certified && <Award className="h-3 w-3 ml-1 text-amber-400" />}
                </Button>
              ))}
            </div>
            {selectedGestor && (
              <div className="mt-4 p-4 bg-slate-700/30 rounded-lg">
                <p className="text-white font-medium">Gestor selecionado: {selectedGestor.nome}</p>
                <p className="text-sm text-slate-400">
                  Vídeos assistidos: {selectedGestor.progresso?.videos_watched?.length || 0} de {videos.length}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal do Quiz */}
      <Dialog open={showQuiz} onOpenChange={setShowQuiz}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <FileQuestion className="h-5 w-5 text-teal-400" />
              Avaliação Final - {selectedGestor?.nome}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              20 questões de múltipla escolha. Cada questão vale 0,5 pontos. Mínimo: 14 acertos (7 pontos).
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="max-h-[60vh] pr-4">
            <div className="space-y-6 py-4">
              {questoes.map((q, idx) => (
                <div key={q.id} className="bg-slate-700/30 rounded-lg p-4">
                  <p className="font-medium text-white mb-3">
                    <span className="text-teal-400 mr-2">{idx + 1}.</span>
                    {q.pergunta}
                  </p>
                  <RadioGroup
                    value={quizAnswers[q.id] || ""}
                    onValueChange={(value) => setQuizAnswers(prev => ({...prev, [q.id]: value}))}
                  >
                    {q.opcoes.map((opcao, oIdx) => {
                      const letra = opcao.charAt(0);
                      return (
                        <div key={oIdx} className="flex items-center space-x-2 py-2">
                          <RadioGroupItem 
                            value={letra} 
                            id={`${q.id}-${letra}`}
                            className="border-slate-500 text-teal-500"
                          />
                          <Label 
                            htmlFor={`${q.id}-${letra}`}
                            className="text-slate-300 cursor-pointer hover:text-white transition-colors"
                          >
                            {opcao}
                          </Label>
                        </div>
                      );
                    })}
                  </RadioGroup>
                </div>
              ))}
            </div>
          </ScrollArea>
          
          <DialogFooter className="border-t border-slate-700 pt-4">
            <div className="flex items-center justify-between w-full">
              <p className="text-sm text-slate-400">
                Respondidas: {Object.keys(quizAnswers).length} de {questoes.length}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowQuiz(false)} className="border-slate-600 text-slate-300">
                  Cancelar
                </Button>
                <Button 
                  onClick={handleSubmitQuiz}
                  disabled={submitting || Object.keys(quizAnswers).length < questoes.length}
                  className="bg-teal-600 hover:bg-teal-700"
                >
                  {submitting ? 'Enviando...' : 'Enviar Respostas'}
                </Button>
              </div>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Resultado */}
      <Dialog open={showResultModal} onOpenChange={setShowResultModal}>
        <DialogContent className={`max-w-md ${quizResult?.passed ? 'bg-gradient-to-br from-green-900 to-slate-900' : 'bg-gradient-to-br from-red-900 to-slate-900'} border-0`}>
          <div className="text-center py-6">
            {quizResult?.passed ? (
              <>
                <div className="h-20 w-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trophy className="h-10 w-10 text-green-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Parabéns!</h2>
                <p className="text-green-400 font-medium mb-4">Você foi aprovado no treinamento!</p>
              </>
            ) : (
              <>
                <div className="h-20 w-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="h-10 w-10 text-red-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Não foi dessa vez</h2>
                <p className="text-red-400 font-medium mb-4">Você precisará fazer reciclagem</p>
              </>
            )}
            
            <div className="bg-slate-800/50 rounded-lg p-4 mb-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-400">Acertos</p>
                  <p className="text-2xl font-bold text-white">{quizResult?.correct_count}/{quizResult?.total_questions}</p>
                </div>
                <div>
                  <p className="text-slate-400">Pontuação</p>
                  <p className="text-2xl font-bold text-white">{quizResult?.score}/{quizResult?.max_score}</p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-700">
                <p className="text-slate-400 text-sm">Mínimo necessário: {quizResult?.minimum_required} acertos</p>
              </div>
            </div>
            
            {quizResult?.passed && quizResult?.certificate_id && (
              <Alert className="bg-green-500/10 border-green-500/30 mb-4">
                <Award className="h-4 w-4 text-green-400" />
                <AlertDescription className="text-green-300">
                  Seu certificado ({quizResult.certificate_id}) já está disponível no Portal do Colaborador!
                </AlertDescription>
              </Alert>
            )}
            
            <p className="text-slate-300 text-sm mb-4">{quizResult?.message}</p>
            
            <Button 
              onClick={() => setShowResultModal(false)}
              className={quizResult?.passed ? "bg-green-600 hover:bg-green-700 w-full" : "bg-red-600 hover:bg-red-700 w-full"}
            >
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default TreinamentoGestoresPage;

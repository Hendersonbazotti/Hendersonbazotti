import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import {
  Play, Pause, CheckCircle, Clock, Users, Calendar, Award,
  Video, FileQuestion, AlertCircle, RefreshCw, Square,
  Trophy, BookOpen, Timer, Coffee, Target, ChevronDown, ChevronUp,
  Upload, Monitor, Utensils, BarChart3, Lock, Send, ArrowLeft, FileCheck, Inbox
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";

const API = process.env.REACT_APP_BACKEND_URL;

// Colors for each session block
const SESSION_COLORS = {
  video: { bg: 'bg-blue-500/15', border: 'border-blue-500/30', text: 'text-blue-400', icon: Video },
  pausa: { bg: 'bg-amber-500/15', border: 'border-amber-500/30', text: 'text-amber-400', icon: Coffee },
  almoco: { bg: 'bg-orange-500/15', border: 'border-orange-500/30', text: 'text-orange-400', icon: Utensils },
  prova: { bg: 'bg-purple-500/15', border: 'border-purple-500/30', text: 'text-purple-400', icon: FileQuestion },
};

function TreinamentoGestoresPage() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [treinamentoInfo, setTreinamentoInfo] = useState(null);
  const [videos, setVideos] = useState([]);
  const [gestores, setGestores] = useState([]);
  const [questoes, setQuestoes] = useState([]);
  const [selectedGestor, setSelectedGestor] = useState(null);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [evolucao, setEvolucao] = useState(null);
  const [examTimer, setExamTimer] = useState(null);
  const [examTimeLeft, setExamTimeLeft] = useState(0);
  const [showEvolucao, setShowEvolucao] = useState(false);
  const [activeVideo, setActiveVideo] = useState(null);
  const [examPasswordGate, setExamPasswordGate] = useState(false);
  const [examPassword, setExamPassword] = useState('');
  const [examPasswordError, setExamPasswordError] = useState('');
  const [sendingToPortal, setSendingToPortal] = useState(false);
  const [sentToPortal, setSentToPortal] = useState(false);
  const [sendingToEvidencias, setSendingToEvidencias] = useState(false);
  const [sentToEvidencias, setSentToEvidencias] = useState(false);
  const timerRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    fetchData();
    // Poll evolucao every 15 seconds
    pollRef.current = setInterval(fetchEvolucao, 15000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [infoRes, videosRes, gestoresRes, questoesRes, evolRes] = await Promise.all([
        axios.get(`${API}/api/treinamento-gestores/info`),
        axios.get(`${API}/api/treinamento-gestores/videos`),
        axios.get(`${API}/api/treinamento-gestores/gestores`),
        axios.get(`${API}/api/treinamento-gestores/questoes`),
        axios.get(`${API}/api/treinamento-gestores/evolucao`).catch(() => ({ data: null }))
      ]);
      setTreinamentoInfo(infoRes.data);
      setVideos(videosRes.data);
      setGestores(gestoresRes.data);
      setQuestoes(questoesRes.data);
      if (evolRes.data) setEvolucao(evolRes.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados do treinamento');
    } finally {
      setLoading(false);
    }
  };

  const fetchEvolucao = async () => {
    try {
      const res = await axios.get(`${API}/api/treinamento-gestores/evolucao`);
      setEvolucao(res.data);
    } catch {}
  };

  const handleVideoAction = async (gestorId, videoId, action) => {
    try {
      await axios.post(`${API}/api/treinamento-gestores/video/action`, {
        gestor_id: gestorId, video_id: videoId, action
      });
      
      // Update local state
      setGestores(prev => prev.map(g => {
        if (g.id === gestorId) {
          const newProgress = { ...g.progresso };
          if (!newProgress.video_sessions) newProgress.video_sessions = {};
          newProgress.video_sessions[videoId] = {
            ...newProgress.video_sessions[videoId],
            status: action === 'finish' ? 'completed' : action
          };
          if (action === 'finish') {
            const watched = [...(newProgress.videos_watched || [])];
            if (!watched.includes(videoId)) watched.push(videoId);
            newProgress.videos_watched = watched;
          }
          return { ...g, progresso: newProgress };
        }
        return g;
      }));

      // Open video player on start/resume
      if (action === 'start') {
        const vid = videos.find(v => v.id === videoId);
        if (vid && vid.youtube_url) {
          setActiveVideo(vid);
        }
      }
      
      // Close video on finish
      if (action === 'finish') {
        if (activeVideo?.id === videoId) setActiveVideo(null);
      }

      const labels = { start: 'iniciado', pause: 'pausado', finish: 'finalizado' };
      toast.success(`Vídeo ${labels[action]}!`);
      fetchEvolucao();
    } catch (error) {
      toast.error('Erro ao registrar ação');
    }
  };

  const handleStartExam = async () => {
    if (!selectedGestor) return;
    // Show password gate first
    setExamPasswordGate(true);
    setExamPassword('');
    setExamPasswordError('');
  };

  const handleExamPasswordConfirm = async () => {
    if (examPassword !== 'Lar 1234') {
      setExamPasswordError('Senha incorreta. Tente novamente.');
      return;
    }
    setExamPasswordGate(false);
    try {
      const res = await axios.post(`${API}/api/treinamento-gestores/exam/start`, {
        gestor_id: selectedGestor.id
      });
      const expiresAt = new Date(res.data.exam_expires_at).getTime();
      startExamTimer(expiresAt);
      setQuizAnswers({});
      setSentToPortal(false);
      setSentToEvidencias(false);
      setShowQuiz(true);
      toast.success('Prova iniciada! Você tem 1 hora.');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao iniciar prova');
    }
  };

  const handleSendToPortal = async () => {
    if (!quizResult || !selectedGestor) return;
    setSendingToPortal(true);
    try {
      await axios.post(`${API}/api/treinamento-gestores/enviar-portal`, {
        gestor_id: selectedGestor.id,
        score: quizResult.score,
        passed: quizResult.passed,
        certificate_id: quizResult.certificate_id
      });
      setSentToPortal(true);
      toast.success(quizResult.passed 
        ? 'Nota e certificado enviados ao Portal do Colaborador!' 
        : 'Resultado enviado ao Portal do Colaborador.');
    } catch (error) {
      toast.error('Erro ao enviar ao portal');
    } finally {
      setSendingToPortal(false);
    }
  };

  const handleSendToEvidencias = async () => {
    if (!quizResult || !selectedGestor) return;
    setSendingToEvidencias(true);
    try {
      await axios.post(`${API}/api/treinamento-gestores/enviar-evidencias`, {
        gestor_id: selectedGestor.id,
        score: quizResult.score,
        passed: quizResult.passed,
        certificate_id: quizResult.certificate_id,
        correct_count: quizResult.correct_count,
        total_questions: quizResult.total_questions
      });
      setSentToEvidencias(true);
      toast.success('Resultado enviado à Central de Evidências!');
    } catch (error) {
      toast.error('Erro ao enviar à central de evidências');
    } finally {
      setSendingToEvidencias(false);
    }
  };

  const startExamTimer = (expiresAt) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const updateTimer = () => {
      const now = Date.now();
      const left = Math.max(0, Math.floor((expiresAt - now) / 1000));
      setExamTimeLeft(left);
      if (left <= 0) {
        clearInterval(timerRef.current);
        toast.error('Tempo esgotado!');
        setShowQuiz(false);
      }
    };
    updateTimer();
    timerRef.current = setInterval(updateTimer, 1000);
  };

  const handleSubmitQuiz = async () => {
    if (!selectedGestor) return;
    if (Object.keys(quizAnswers).length < questoes.length) {
      toast.error('Responda todas as questões antes de enviar.');
      return;
    }
    setSubmitting(true);
    try {
      const answers = Object.entries(quizAnswers).map(([qId, answer]) => ({
        question_id: qId, answer
      }));
      const response = await axios.post(`${API}/api/treinamento-gestores/quiz/submit`, {
        gestor_id: selectedGestor.id, answers
      });
      if (timerRef.current) clearInterval(timerRef.current);
      setQuizResult(response.data);
      setShowQuiz(false);
      setShowResultModal(true);
      fetchData();
    } catch (error) {
      toast.error('Erro ao enviar prova');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetQuiz = async (gestorId) => {
    try {
      await axios.post(`${API}/api/treinamento-gestores/reset/${gestorId}`);
      toast.success('Quiz resetado.');
      fetchData();
    } catch { toast.error('Erro ao resetar'); }
  };

  const getGestorProgress = (gestor) => {
    const watched = gestor.progresso?.videos_watched?.length || 0;
    return Math.round((watched / 8) * 100);
  };

  const canTakeQuiz = (gestor) => (gestor.progresso?.videos_watched?.length || 0) >= 8;

  const getVideoStatus = (gestor, videoId) => {
    if (!gestor?.progresso) return 'not_started';
    if (gestor.progresso.videos_watched?.includes(videoId)) return 'completed';
    const session = gestor.progresso.video_sessions?.[videoId];
    return session?.status || 'not_started';
  };

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-6" data-testid="treinamento-gestores-page">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-800 to-slate-800/80 border border-slate-700 rounded-2xl p-6" data-testid="treinamento-header">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white mb-1 flex items-center gap-3">
                <BookOpen className="h-7 w-7 text-teal-400" />
                {treinamentoInfo?.titulo}
              </h1>
              <p className="text-slate-400 text-sm mb-4">{treinamentoInfo?.descricao}</p>
              <div className="flex flex-wrap gap-3">
                <Badge variant="outline" className="border-teal-500/30 text-teal-400 px-3 py-1">
                  <Calendar className="h-3 w-3 mr-1" /> {treinamentoInfo?.data}
                </Badge>
                <Badge variant="outline" className="border-blue-500/30 text-blue-400 px-3 py-1">
                  <Clock className="h-3 w-3 mr-1" /> 09:00 - 18:00
                </Badge>
                <Badge variant="outline" className="border-amber-500/30 text-amber-400 px-3 py-1">
                  <Video className="h-3 w-3 mr-1" /> 8 vídeos (30 min cada)
                </Badge>
                <Badge variant="outline" className="border-purple-500/30 text-purple-400 px-3 py-1">
                  <FileQuestion className="h-3 w-3 mr-1" /> Prova 17h-18h
                </Badge>
              </div>
            </div>
            <Button onClick={() => setShowEvolucao(!showEvolucao)} variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700" data-testid="toggle-evolucao-btn">
              <BarChart3 className="h-4 w-4 mr-2" />
              {showEvolucao ? 'Ocultar' : 'Ver'} Evolução
            </Button>
          </div>
        </div>

        {/* ========= PAINEL DO GESTOR SELECIONADO + PROVA (DESTAQUE) ========= */}
        {selectedGestor && (
          <Card className="bg-gradient-to-r from-purple-900/30 to-slate-900 border-2 border-purple-500/40 shadow-lg shadow-purple-500/10" data-testid="selected-gestor-panel">
            <CardContent className="p-5">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <div className={`h-14 w-14 rounded-full flex items-center justify-center text-lg font-bold ${
                    selectedGestor.progresso?.certified ? 'bg-green-500/20 text-green-400 ring-2 ring-green-500/30' :
                    'bg-purple-500/20 text-purple-400 ring-2 ring-purple-500/30'
                  }`}>
                    {selectedGestor.progresso?.certified ? <Award className="h-7 w-7" /> : selectedGestor.nome?.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">{selectedGestor.nome}</h3>
                    <p className="text-sm text-slate-400">{selectedGestor.cargo} — {selectedGestor.setor}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <Progress value={getGestorProgress(selectedGestor)} className="w-32 h-2" />
                      <span className="text-xs text-slate-400">
                        {selectedGestor.progresso?.videos_watched?.length || 0}/8 vídeos
                      </span>
                      {selectedGestor.progresso?.certified && (
                        <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">
                          Aprovado — Nota {selectedGestor.progresso.quiz_score}
                        </Badge>
                      )}
                      {selectedGestor.progresso?.quiz_completed && !selectedGestor.progresso?.quiz_passed && (
                        <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                          Reprovado — Nota {selectedGestor.progresso.quiz_score}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {canTakeQuiz(selectedGestor) && !selectedGestor.progresso?.quiz_completed && (
                    <Button onClick={handleStartExam} size="lg" className="bg-purple-600 hover:bg-purple-700 text-base px-6 py-3 h-auto animate-pulse" data-testid="start-exam-btn">
                      <FileQuestion className="h-5 w-5 mr-2" /> INICIAR PROVA (1h)
                    </Button>
                  )}
                  {!canTakeQuiz(selectedGestor) && !selectedGestor.progresso?.quiz_completed && (
                    <div className="text-sm text-slate-500 bg-slate-800 px-4 py-2 rounded-lg border border-slate-700">
                      <Lock className="h-4 w-4 inline mr-1" />
                      Prova liberada após 8/8 vídeos
                    </div>
                  )}
                  {selectedGestor.progresso?.quiz_completed && !selectedGestor.progresso?.quiz_passed && (
                    <Button onClick={() => handleResetQuiz(selectedGestor.id)} variant="outline" className="border-amber-500/30 text-amber-400">
                      <RefreshCw className="h-4 w-4 mr-2" /> Resetar Prova
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Agenda Visual do Dia */}
        <Card className="bg-slate-900/50 border-slate-700" data-testid="agenda-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-lg flex items-center gap-2">
              <Target className="h-5 w-5 text-teal-400" />
              Agenda do Dia
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              {/* Timeline */}
              <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-slate-700"></div>
              <div className="space-y-2">
                {treinamentoInfo?.agenda?.map((item, idx) => {
                  const style = SESSION_COLORS[item.tipo] || SESSION_COLORS.video;
                  const Icon = style.icon;
                  const isVideo = item.tipo === 'video';
                  const videoStatus = isVideo && selectedGestor ? getVideoStatus(selectedGestor, item.video_id) : null;
                  
                  return (
                    <div key={idx} className={`relative flex items-center gap-4 pl-12 py-2 rounded-lg ${style.bg} border ${style.border}`}>
                      {/* Timeline dot */}
                      <div className={`absolute left-4 w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        videoStatus === 'completed' ? 'bg-green-500 border-green-400' :
                        videoStatus === 'start' ? 'bg-blue-500 border-blue-400 animate-pulse' :
                        videoStatus === 'pause' ? 'bg-amber-500 border-amber-400' :
                        'bg-slate-700 border-slate-500'
                      }`}>
                        {videoStatus === 'completed' && <CheckCircle className="h-3 w-3 text-white" />}
                        {videoStatus === 'start' && <Play className="h-2.5 w-2.5 text-white" />}
                        {videoStatus === 'pause' && <Pause className="h-2.5 w-2.5 text-white" />}
                      </div>
                      
                      <div className="flex items-center gap-3 flex-1">
                        <Icon className={`h-4 w-4 ${style.text} flex-shrink-0`} />
                        <span className={`text-xs font-mono ${style.text} w-24 flex-shrink-0`}>
                          {item.hora} - {item.fim}
                        </span>
                        <span className="text-sm text-slate-200">{item.label}</span>
                      </div>
                      
                      {/* Video action buttons */}
                      {isVideo && selectedGestor && (
                        <div className="flex items-center gap-1 pr-3">
                          {videoStatus === 'not_started' && (
                            <Button size="sm" onClick={() => handleVideoAction(selectedGestor.id, item.video_id, 'start')}
                              className="bg-blue-600 hover:bg-blue-700 h-7 px-3 text-xs" data-testid={`start-${item.video_id}`}>
                              <Play className="h-3 w-3 mr-1" /> Iniciar
                            </Button>
                          )}
                          {videoStatus === 'start' && (
                            <>
                              <Button size="sm" onClick={() => handleVideoAction(selectedGestor.id, item.video_id, 'pause')}
                                className="bg-amber-600 hover:bg-amber-700 h-7 px-3 text-xs" data-testid={`pause-${item.video_id}`}>
                                <Pause className="h-3 w-3 mr-1" /> Pausar
                              </Button>
                              <Button size="sm" onClick={() => handleVideoAction(selectedGestor.id, item.video_id, 'finish')}
                                className="bg-green-600 hover:bg-green-700 h-7 px-3 text-xs" data-testid={`finish-${item.video_id}`}>
                                <Square className="h-3 w-3 mr-1" /> Finalizar
                              </Button>
                            </>
                          )}
                          {videoStatus === 'pause' && (
                            <>
                              <Button size="sm" onClick={() => handleVideoAction(selectedGestor.id, item.video_id, 'start')}
                                className="bg-blue-600 hover:bg-blue-700 h-7 px-3 text-xs">
                                <Play className="h-3 w-3 mr-1" /> Retomar
                              </Button>
                              <Button size="sm" onClick={() => handleVideoAction(selectedGestor.id, item.video_id, 'finish')}
                                className="bg-green-600 hover:bg-green-700 h-7 px-3 text-xs">
                                <Square className="h-3 w-3 mr-1" /> Finalizar
                              </Button>
                            </>
                          )}
                          {videoStatus === 'completed' && (
                            <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">
                              <CheckCircle className="h-3 w-3 mr-1" /> Concluído
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Selecionar Gestor + Progresso */}
        <Card className="bg-slate-900/50 border-slate-700" data-testid="gestor-selector-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-lg flex items-center gap-2">
              <Users className="h-5 w-5 text-teal-400" />
              Gestores ({gestores.length}) — Selecione para acompanhar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {gestores.map((g, idx) => {
                const prog = getGestorProgress(g);
                const isSelected = selectedGestor?.id === g.id;
                const watched = g.progresso?.videos_watched?.length || 0;
                
                return (
                  <div key={g.id || idx}
                    onClick={() => setSelectedGestor(g)}
                    className={`cursor-pointer rounded-lg p-3 border transition-all ${
                      isSelected ? 'bg-teal-500/10 border-teal-500/50 ring-1 ring-teal-500/30' : 'bg-slate-800/50 border-slate-700 hover:border-slate-500'
                    }`}
                    data-testid={`gestor-card-${idx}`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold ${
                        g.progresso?.certified ? 'bg-green-500/20 text-green-400' :
                        prog > 0 ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-700 text-slate-400'
                      }`}>
                        {g.progresso?.certified ? <Award className="h-5 w-5" /> : g.nome?.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{g.nome}</p>
                        <p className="text-xs text-slate-400 truncate">{g.cargo} - {g.setor}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Progress value={prog} className="flex-1 h-2" />
                      <span className="text-xs text-slate-400 w-16 text-right">{watched}/8 vídeos</span>
                    </div>
                    
                    {/* Status badges */}
                    <div className="mt-2">
                      {g.progresso?.certified && (
                        <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">
                          <Award className="h-3 w-3 mr-1" /> Aprovado - Nota {g.progresso.quiz_score}
                        </Badge>
                      )}
                      {g.progresso?.quiz_completed && !g.progresso?.quiz_passed && (
                        <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                          Aguardando Reciclagem - Nota {g.progresso.quiz_score}
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected gestor actions - moved to top of page as standalone section */}
          </CardContent>
        </Card>

        {/* Evolução em Tempo Real (collapsible) */}
        {showEvolucao && evolucao && (
          <Card className="bg-slate-900/50 border-slate-700" data-testid="evolucao-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-lg flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-amber-400" />
                Evolução em Tempo Real
                <span className="text-xs text-slate-500 font-normal ml-2">(atualiza a cada 15s)</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Summary stats */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
                <div className="bg-slate-800 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-white">{evolucao.total_gestores}</p>
                  <p className="text-xs text-slate-400">Total Gestores</p>
                </div>
                <div className="bg-slate-800 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-blue-400">{evolucao.em_andamento}</p>
                  <p className="text-xs text-slate-400">Em Andamento</p>
                </div>
                <div className="bg-slate-800 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-amber-400">{evolucao.videos_concluidos}</p>
                  <p className="text-xs text-slate-400">Vídeos Concluídos</p>
                </div>
                <div className="bg-slate-800 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-green-400">{evolucao.aprovados}</p>
                  <p className="text-xs text-slate-400">Aprovados</p>
                </div>
                <div className="bg-slate-800 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-red-400">{evolucao.reprovados}</p>
                  <p className="text-xs text-slate-400">Reprovados</p>
                </div>
              </div>
              
              {/* Per-gestor evolution */}
              <div className="space-y-2">
                {evolucao.gestores?.map((g, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-slate-800/50 rounded-lg p-2">
                    <div className="w-32 truncate text-sm text-slate-300">{g.nome?.split(' ').slice(0,2).join(' ')}</div>
                    <div className="flex-1 flex items-center gap-1">
                      {[1,2,3,4,5,6,7,8].map(v => {
                        const vId = `video_${v}`;
                        const isWatched = g.videos_assistidos >= v;
                        const isCurrent = g.current_video?.video_id === vId;
                        return (
                          <div key={v} className={`h-6 flex-1 rounded-sm flex items-center justify-center text-[10px] font-medium ${
                            isWatched ? 'bg-green-500/30 text-green-400' :
                            isCurrent ? 'bg-blue-500/30 text-blue-400 animate-pulse' :
                            'bg-slate-700/50 text-slate-500'
                          }`}>
                            V{v}
                          </div>
                        );
                      })}
                    </div>
                    <div className="w-20 text-right">
                      {g.certified ? (
                        <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-[10px]">
                          {g.quiz_score}/10
                        </Badge>
                      ) : g.status === 'reprovado' ? (
                        <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-[10px]">
                          {g.quiz_score}/10
                        </Badge>
                      ) : (
                        <span className="text-xs text-slate-500">{g.videos_assistidos}/8</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* =================== PLAYER DE VÍDEO COM MOLDURA =================== */}
        {activeVideo && (
          <Card className="bg-slate-900/50 border-2 border-teal-500/40 shadow-lg shadow-teal-500/10" data-testid="video-player-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-lg flex items-center gap-3">
                  <div className="h-8 w-8 bg-red-500/20 rounded-lg flex items-center justify-center">
                    <Play className="h-4 w-4 text-red-400" />
                  </div>
                  <div>
                    <span>Vídeo {activeVideo.ordem} — {activeVideo.titulo}</span>
                    <p className="text-sm text-slate-400 font-normal mt-0.5">{activeVideo.descricao}</p>
                  </div>
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="border-teal-500/30 text-teal-400">
                    <Clock className="h-3 w-3 mr-1" /> {activeVideo.horario}
                  </Badge>
                  <Button size="sm" variant="ghost" className="text-slate-400 hover:text-white"
                    onClick={() => setActiveVideo(null)}>
                    Fechar
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Moldura do Vídeo */}
              <div className="relative rounded-xl overflow-hidden border-4 border-slate-700 bg-black shadow-inner">
                <div className="absolute inset-0 rounded-xl ring-1 ring-teal-500/20 pointer-events-none z-10"></div>
                <div className="aspect-video">
                  <iframe
                    src={`${activeVideo.youtube_url}?autoplay=1&rel=0&modestbranding=1`}
                    title={activeVideo.titulo}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    data-testid="youtube-player"
                  />
                </div>
                {/* Frame corners */}
                <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-teal-400 rounded-tl-lg"></div>
                <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-teal-400 rounded-tr-lg"></div>
                <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-teal-400 rounded-bl-lg"></div>
                <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-teal-400 rounded-br-lg"></div>
              </div>
              {/* Info bar below video */}
              <div className="flex items-center justify-between mt-3 px-1">
                <div className="flex items-center gap-3 text-sm text-slate-400">
                  <span className="flex items-center gap-1"><Video className="h-4 w-4" /> {activeVideo.duracao}</span>
                  <span className="flex items-center gap-1"><Calendar className="h-4 w-4" /> {activeVideo.sessao === 'manha' ? 'Sessão Manhã' : 'Sessão Tarde'}</span>
                </div>
                {selectedGestor && (
                  <Button size="sm" onClick={() => handleVideoAction(selectedGestor.id, activeVideo.id, 'finish')}
                    className="bg-green-600 hover:bg-green-700" data-testid="finish-active-video">
                    <CheckCircle className="h-4 w-4 mr-1" /> Marcar como Concluído
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Lista de Vídeos com Thumbnails */}
        <Card className="bg-slate-900/50 border-slate-700" data-testid="videos-list-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-lg flex items-center gap-2">
              <Video className="h-5 w-5 text-red-400" />
              Vídeos do Treinamento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {videos.map((vid, idx) => {
                const isPlaying = activeVideo?.id === vid.id;
                const isWatched = selectedGestor?.progresso?.videos_watched?.includes(vid.id);
                const vidStatus = selectedGestor ? getVideoStatus(selectedGestor, vid.id) : 'not_started';
                
                return (
                  <div 
                    key={vid.id}
                    className={`rounded-lg overflow-hidden border cursor-pointer transition-all ${
                      isPlaying ? 'border-teal-500 ring-2 ring-teal-500/30 scale-[1.02]' :
                      isWatched ? 'border-green-500/30 opacity-80' : 
                      'border-slate-700 hover:border-slate-500'
                    }`}
                    onClick={() => vid.youtube_url && setActiveVideo(vid)}
                    data-testid={`video-thumb-${idx}`}
                  >
                    {/* YouTube Thumbnail */}
                    <div className="relative aspect-video bg-slate-800">
                      <img 
                        src={`https://img.youtube.com/vi/${vid.youtube_id}/mqdefault.jpg`}
                        alt={vid.titulo}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        {isWatched ? (
                          <div className="h-10 w-10 bg-green-500/90 rounded-full flex items-center justify-center">
                            <CheckCircle className="h-6 w-6 text-white" />
                          </div>
                        ) : isPlaying ? (
                          <div className="h-10 w-10 bg-teal-500/90 rounded-full flex items-center justify-center animate-pulse">
                            <Pause className="h-5 w-5 text-white" />
                          </div>
                        ) : (
                          <div className="h-10 w-10 bg-red-600/90 rounded-full flex items-center justify-center hover:scale-110 transition-transform">
                            <Play className="h-5 w-5 text-white ml-0.5" />
                          </div>
                        )}
                      </div>
                      <div className="absolute bottom-1 right-1 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
                        {vid.duracao}
                      </div>
                      <div className="absolute top-1 left-1 bg-black/70 text-slate-300 text-[10px] px-1.5 py-0.5 rounded font-mono">
                        {vid.horario}
                      </div>
                    </div>
                    <div className="p-2 bg-slate-800/80">
                      <p className="text-xs font-medium text-white leading-tight truncate">{vid.titulo}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{vid.sessao === 'manha' ? 'Manhã' : 'Tarde'} — Vídeo {vid.ordem}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* =================== MODAL SENHA DA PROVA =================== */}
      <Dialog open={examPasswordGate} onOpenChange={setExamPasswordGate}>
        <DialogContent className="max-w-sm bg-slate-900 border-slate-700" data-testid="exam-password-modal">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Lock className="h-5 w-5 text-purple-400" />
              Acesso à Prova
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Digite a senha para liberar a prova de {selectedGestor?.nome}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <input
              type="password"
              className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              placeholder="Senha da prova"
              value={examPassword}
              onChange={(e) => { setExamPassword(e.target.value); setExamPasswordError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleExamPasswordConfirm()}
              data-testid="exam-password-input"
            />
            {examPasswordError && (
              <p className="text-sm text-red-400">{examPasswordError}</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-slate-600 text-slate-300" onClick={() => setExamPasswordGate(false)}>
              Cancelar
            </Button>
            <Button className="bg-purple-600 hover:bg-purple-700" onClick={handleExamPasswordConfirm} data-testid="exam-password-confirm">
              <Lock className="h-4 w-4 mr-2" />
              Liberar Prova
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* =================== MODAL DA PROVA =================== */}
      <Dialog open={showQuiz} onOpenChange={(open) => { if (!open && examTimeLeft > 0) return; setShowQuiz(open); }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden bg-slate-900 border-slate-700" data-testid="exam-modal">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center justify-between">
              <span className="flex items-center gap-2">
                <FileQuestion className="h-5 w-5 text-purple-400" />
                Prova Final — {selectedGestor?.nome}
              </span>
              {/* Timer */}
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full font-mono text-lg ${
                examTimeLeft <= 300 ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-purple-500/20 text-purple-400'
              }`} data-testid="exam-timer">
                <Timer className="h-5 w-5" />
                {formatTimer(examTimeLeft)}
              </div>
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              20 questões (múltipla escolha + verdadeiro/falso). Mínimo 14 acertos (nota 7). Cada questão vale 0,5.
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="max-h-[55vh] pr-4">
            <div className="space-y-5 py-4">
              {questoes.map((q, idx) => (
                <div key={q.id} className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                  <div className="flex items-start gap-2 mb-3">
                    <span className="bg-purple-500/20 text-purple-400 text-xs font-bold px-2 py-1 rounded-full">{idx + 1}</span>
                    <div>
                      <Badge variant="outline" className={`mb-1 text-[10px] ${q.tipo === 'verdadeiro_falso' ? 'border-amber-500/30 text-amber-400' : 'border-blue-500/30 text-blue-400'}`}>
                        {q.tipo === 'verdadeiro_falso' ? 'V ou F' : 'Múltipla Escolha'}
                      </Badge>
                      <p className="text-sm font-medium text-white">{q.pergunta}</p>
                    </div>
                  </div>
                  <RadioGroup
                    value={quizAnswers[q.id] || ""}
                    onValueChange={(value) => setQuizAnswers(prev => ({...prev, [q.id]: value}))}
                  >
                    {q.opcoes.map((opcao, oIdx) => {
                      const value = q.tipo === 'verdadeiro_falso' ? opcao : opcao.charAt(0);
                      return (
                        <div key={oIdx} className="flex items-center space-x-2 py-1.5 px-2 rounded hover:bg-slate-700/30">
                          <RadioGroupItem value={value} id={`${q.id}-${oIdx}`} className="border-slate-500 text-teal-500" />
                          <Label htmlFor={`${q.id}-${oIdx}`} className="text-slate-300 cursor-pointer text-sm">{opcao}</Label>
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
                Respondidas: <span className="text-white font-medium">{Object.keys(quizAnswers).length}</span> de {questoes.length}
              </p>
              <Button 
                onClick={handleSubmitQuiz}
                disabled={submitting || Object.keys(quizAnswers).length < questoes.length}
                className="bg-purple-600 hover:bg-purple-700"
                data-testid="submit-exam-btn"
              >
                {submitting ? 'Corrigindo...' : 'Enviar Prova'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* =================== MODAL DE RESULTADO COM AÇÕES =================== */}
      <Dialog open={showResultModal} onOpenChange={setShowResultModal}>
        <DialogContent className={`max-w-lg border-0 ${quizResult?.passed ? 'bg-gradient-to-br from-green-900/90 to-slate-900' : 'bg-gradient-to-br from-red-900/90 to-slate-900'}`}>
          <div className="py-4" data-testid="result-modal">
            {/* Resultado */}
            <div className="text-center mb-6">
              {quizResult?.passed ? (
                <>
                  <div className="h-20 w-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Trophy className="h-10 w-10 text-green-400" />
                  </div>
                  <h2 className="text-2xl font-bold text-white mb-1">Aprovado!</h2>
                  <p className="text-green-400 text-sm">Nota {quizResult.score}/10 — Certificado gerado</p>
                </>
              ) : (
                <>
                  <div className="h-20 w-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="h-10 w-10 text-red-400" />
                  </div>
                  <h2 className="text-2xl font-bold text-white mb-1">Não Aprovado</h2>
                  <p className="text-red-400 text-sm">Nota {quizResult?.score}/10 — Aguarde novo treinamento</p>
                </>
              )}
            </div>
            
            {/* Score card */}
            <div className="bg-slate-800/60 rounded-lg p-4 mb-4">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-slate-400 text-xs">Acertos</p>
                  <p className="text-2xl font-bold text-white">{quizResult?.correct_count}/{quizResult?.total_questions}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Nota</p>
                  <p className={`text-2xl font-bold ${quizResult?.passed ? 'text-green-400' : 'text-red-400'}`}>{quizResult?.score}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Mínimo</p>
                  <p className="text-2xl font-bold text-slate-400">7,0</p>
                </div>
              </div>
            </div>
            
            {quizResult?.certificate_id && (
              <div className="text-center mb-4">
                <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-sm px-3 py-1">
                  <Award className="h-4 w-4 mr-1" /> {quizResult.certificate_id}
                </Badge>
              </div>
            )}
            
            <p className="text-xs text-slate-500 text-center mb-4">Gestor: {selectedGestor?.nome}</p>
            
            {/* Botões de Ação */}
            <div className="space-y-2">
              {/* Enviar ao Portal do Colaborador */}
              <Button 
                className={`w-full ${sentToPortal ? 'bg-green-700' : 'bg-teal-600 hover:bg-teal-700'}`}
                onClick={handleSendToPortal}
                disabled={sendingToPortal || sentToPortal}
                data-testid="send-to-portal-btn"
              >
                {sentToPortal ? (
                  <><CheckCircle className="h-4 w-4 mr-2" /> Enviado ao Portal do Colaborador</>
                ) : sendingToPortal ? (
                  'Enviando ao Portal...'
                ) : (
                  <><Send className="h-4 w-4 mr-2" /> Enviar {quizResult?.passed ? 'Nota + Certificado' : 'Resultado'} ao Portal do Colaborador</>
                )}
              </Button>
              
              {/* Enviar à Central de Evidências */}
              <Button 
                className={`w-full ${sentToEvidencias ? 'bg-green-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                onClick={handleSendToEvidencias}
                disabled={sendingToEvidencias || sentToEvidencias}
                data-testid="send-to-evidencias-btn"
              >
                {sentToEvidencias ? (
                  <><CheckCircle className="h-4 w-4 mr-2" /> Enviado à Central de Evidências</>
                ) : sendingToEvidencias ? (
                  'Enviando à Central...'
                ) : (
                  <><Inbox className="h-4 w-4 mr-2" /> Enviar à Central de Evidências</>
                )}
              </Button>
              
              {/* Voltar ao Treinamento */}
              <Button 
                variant="outline" 
                className="w-full border-slate-600 text-slate-300 hover:bg-slate-800"
                onClick={() => { setShowResultModal(false); setQuizResult(null); }}
                data-testid="back-to-training-btn"
              >
                <ArrowLeft className="h-4 w-4 mr-2" /> Voltar à Página de Treinamento
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default TreinamentoGestoresPage;

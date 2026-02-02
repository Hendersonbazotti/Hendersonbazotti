import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  ClipboardCheck, ChevronRight, ChevronLeft, CheckCircle2,
  AlertTriangle, Shield, ArrowRight, Loader2, Mail, User,
  Building2, Phone, Send, RefreshCcw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

const API = process.env.REACT_APP_BACKEND_URL;

function DiagnosticoRapidoPage() {
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [showContactForm, setShowContactForm] = useState(false);
  const [contactData, setContactData] = useState({
    nome: '',
    email: '',
    whatsapp: '',
    empresa: '',
    perfil: 'empresa'
  });

  useEffect(() => {
    loadQuestions();
  }, []);

  const loadQuestions = async () => {
    try {
      const response = await axios.get(`${API}/api/diagnostico/questions`);
      setQuestions(response.data.questions);
    } catch (err) {
      console.error('Error loading questions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (questionId, value) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
    
    // Auto-advance to next question after short delay
    if (currentQuestion < questions.length - 1) {
      setTimeout(() => {
        setCurrentQuestion(prev => prev + 1);
      }, 300);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
    }
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    
    try {
      const answersArray = Object.entries(answers).map(([qId, value]) => ({
        question_id: parseInt(qId),
        answer: value
      }));
      
      const response = await axios.post(`${API}/api/diagnostico/submit`, {
        answers: answersArray,
        ...contactData
      });
      
      setResult(response.data.result);
    } catch (err) {
      console.error('Error submitting:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestart = () => {
    setAnswers({});
    setCurrentQuestion(0);
    setResult(null);
    setShowContactForm(false);
    setContactData({
      nome: '',
      email: '',
      whatsapp: '',
      empresa: '',
      perfil: 'empresa'
    });
  };

  const progress = questions.length > 0 
    ? ((Object.keys(answers).length / questions.length) * 100) 
    : 0;

  const allAnswered = Object.keys(answers).length === questions.length;

  const colorConfig = {
    verde: {
      bg: 'bg-green-500/20',
      border: 'border-green-500/30',
      text: 'text-green-400',
      icon: '🟢',
      gradient: 'from-green-500/20 to-green-600/10'
    },
    amarelo: {
      bg: 'bg-yellow-500/20',
      border: 'border-yellow-500/30',
      text: 'text-yellow-400',
      icon: '🟡',
      gradient: 'from-yellow-500/20 to-yellow-600/10'
    },
    vermelho: {
      bg: 'bg-red-500/20',
      border: 'border-red-500/30',
      text: 'text-red-400',
      icon: '🔴',
      gradient: 'from-red-500/20 to-red-600/10'
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-teal-400 animate-spin" />
      </div>
    );
  }

  // Result state
  if (result) {
    const config = colorConfig[result.color] || colorConfig.amarelo;
    
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="diagnostico-result">
        {/* Header */}
        <header className="border-b border-slate-700/50 bg-slate-900/90 backdrop-blur-lg sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <Link to="/" className="text-xl font-bold text-white">
                Dr. Line
              </Link>
              <Link to="/login">
                <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                  Entrar
                </Button>
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-4 py-12">
          {/* Result Card */}
          <Card className={`${config.bg} ${config.border} border-2 mb-8`} data-testid="result-card">
            <CardContent className="pt-8 text-center">
              <div className="text-6xl mb-4">{config.icon}</div>
              <h1 className={`text-3xl font-bold ${config.text} mb-2`} data-testid="result-title">
                {result.title}
              </h1>
              <p className="text-slate-400 text-lg mb-6">{result.subtitle}</p>
              
              <div className={`inline-flex items-center gap-3 px-6 py-3 rounded-full ${config.bg} ${config.border} border`}>
                <span className="text-slate-300">Pontuação:</span>
                <span className={`text-2xl font-bold ${config.text}`} data-testid="result-score">
                  {result.score}/{result.max_score}
                </span>
                <span className="text-slate-500">({result.percentage}%)</span>
              </div>
            </CardContent>
          </Card>

          {/* Category Breakdown */}
          <Card className="bg-slate-800/50 border-slate-700 mb-8">
            <CardHeader>
              <CardTitle className="text-white text-lg">Resultado por Categoria</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {result.category_results?.map((cat, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="w-36 text-sm text-slate-400 truncate">{cat.label}</div>
                    <div className="flex-1">
                      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all ${
                            cat.percentage >= 70 ? 'bg-green-500' :
                            cat.percentage >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${cat.percentage}%` }}
                        />
                      </div>
                    </div>
                    <div className="w-12 text-right text-sm text-slate-400">{cat.percentage}%</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recommendations */}
          <Card className="bg-slate-800/50 border-slate-700 mb-8">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-teal-400" />
                Recomendações para sua empresa
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3">
                {result.recommendations?.map((rec, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center text-sm font-medium">
                      {idx + 1}
                    </span>
                    <span className="text-slate-300">{rec}</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          {/* CTA */}
          <div className="text-center space-y-4">
            <Link to="/quero-contato?utm_source=diagnostico&utm_campaign=result">
              <Button className="bg-teal-600 hover:bg-teal-700 text-white h-14 px-8 text-lg" data-testid="cta-especialista">
                Quero orientação do especialista
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            
            <div className="flex items-center justify-center gap-4">
              <Button 
                variant="outline" 
                className="border-slate-600 text-slate-300 hover:bg-slate-700"
                onClick={handleRestart}
              >
                <RefreshCcw className="w-4 h-4 mr-2" />
                Refazer diagnóstico
              </Button>
              <Link to="/planner-nr1">
                <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                  Baixar Planner NR-1
                </Button>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Contact form before submitting
  if (showContactForm) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="diagnostico-contact">
        {/* Header */}
        <header className="border-b border-slate-700/50 bg-slate-900/90 backdrop-blur-lg sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <Link to="/" className="text-xl font-bold text-white">
                Dr. Line
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 py-12">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-teal-500/20 rounded-full mb-4">
              <CheckCircle2 className="w-8 h-8 text-teal-400" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Diagnóstico completo!</h1>
            <p className="text-slate-400">
              Preencha seus dados para ver o resultado e receber por email.
            </p>
          </div>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="pt-6 space-y-4">
              <div>
                <Label className="text-slate-300">Nome</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    value={contactData.nome}
                    onChange={(e) => setContactData(prev => ({ ...prev, nome: e.target.value }))}
                    placeholder="Seu nome"
                    className="bg-slate-700/50 border-slate-600 text-white pl-10"
                    data-testid="input-nome"
                  />
                </div>
              </div>

              <div>
                <Label className="text-slate-300">Email <span className="text-slate-500">(opcional)</span></Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    type="email"
                    value={contactData.email}
                    onChange={(e) => setContactData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="email@empresa.com"
                    className="bg-slate-700/50 border-slate-600 text-white pl-10"
                    data-testid="input-email"
                  />
                </div>
                <p className="text-slate-500 text-xs mt-1">Preencha para receber o resultado por email</p>
              </div>

              <div>
                <Label className="text-slate-300">WhatsApp <span className="text-slate-500">(opcional)</span></Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    value={contactData.whatsapp}
                    onChange={(e) => setContactData(prev => ({ ...prev, whatsapp: e.target.value }))}
                    placeholder="(11) 99999-9999"
                    className="bg-slate-700/50 border-slate-600 text-white pl-10"
                  />
                </div>
              </div>

              <div>
                <Label className="text-slate-300">Empresa <span className="text-slate-500">(opcional)</span></Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    value={contactData.empresa}
                    onChange={(e) => setContactData(prev => ({ ...prev, empresa: e.target.value }))}
                    placeholder="Nome da empresa"
                    className="bg-slate-700/50 border-slate-600 text-white pl-10"
                  />
                </div>
              </div>

              <div className="pt-4 space-y-3">
                <Button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white h-12"
                  data-testid="btn-ver-resultado"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Calculando...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 mr-2" />
                      Ver meu resultado
                    </>
                  )}
                </Button>
                
                <Button
                  variant="ghost"
                  onClick={() => setShowContactForm(false)}
                  className="w-full text-slate-400 hover:text-white"
                >
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Voltar às perguntas
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  // Quiz state
  const currentQ = questions[currentQuestion];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="diagnostico-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/90 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-white">
              Dr. Line
            </Link>
            <div className="flex items-center gap-4">
              <Link to="/login">
                <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                  Entrar
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400 text-sm">
              Pergunta {currentQuestion + 1} de {questions.length}
            </span>
            <span className="text-teal-400 text-sm font-medium">
              {Math.round(progress)}% completo
            </span>
          </div>
          <Progress value={progress} className="h-2 bg-slate-700" />
        </div>

        {/* Question Card */}
        {currentQ && (
          <Card className="bg-slate-800/50 border-slate-700 mb-6" data-testid="question-card">
            <CardHeader>
              <div className="flex items-center gap-2 text-teal-400 text-sm mb-2">
                <ClipboardCheck className="w-4 h-4" />
                <span className="capitalize">{currentQ.category?.replace('_', ' ')}</span>
              </div>
              <CardTitle className="text-white text-xl leading-relaxed" data-testid="question-text">
                {currentQ.question}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {currentQ.options?.map((option, idx) => {
                  const isSelected = answers[currentQ.id] === option.value;
                  return (
                    <button
                      key={idx}
                      onClick={() => handleAnswer(currentQ.id, option.value)}
                      className={`w-full text-left p-4 rounded-lg border transition-all ${
                        isSelected
                          ? 'bg-teal-500/20 border-teal-500 text-white'
                          : 'bg-slate-700/30 border-slate-600 text-slate-300 hover:bg-slate-700/50 hover:border-slate-500'
                      }`}
                      data-testid={`option-${option.value}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          isSelected ? 'border-teal-500 bg-teal-500' : 'border-slate-500'
                        }`}>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-white" />}
                        </div>
                        <span>{option.label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentQuestion === 0}
            className="border-slate-600 text-slate-300 hover:bg-slate-700 disabled:opacity-50"
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Anterior
          </Button>

          {currentQuestion === questions.length - 1 ? (
            <Button
              onClick={() => setShowContactForm(true)}
              disabled={!allAnswered}
              className="bg-teal-600 hover:bg-teal-700 text-white disabled:opacity-50"
              data-testid="btn-finalizar"
            >
              Finalizar diagnóstico
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              disabled={!answers[currentQ?.id]}
              className="bg-teal-600 hover:bg-teal-700 text-white disabled:opacity-50"
            >
              Próxima
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>

        {/* Quick navigation dots */}
        <div className="flex items-center justify-center gap-2 mt-8">
          {questions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentQuestion(idx)}
              className={`w-3 h-3 rounded-full transition-all ${
                idx === currentQuestion
                  ? 'bg-teal-500 w-6'
                  : answers[q.id] !== undefined
                  ? 'bg-teal-500/50'
                  : 'bg-slate-600'
              }`}
            />
          ))}
        </div>

        {/* Info */}
        <div className="mt-8 text-center">
          <p className="text-slate-500 text-sm">
            Este diagnóstico é gratuito e não requer login.
            <br />
            Seus dados são protegidos conforme nossa{' '}
            <Link to="/lgpd-seguranca" className="text-teal-400 hover:underline">
              política de privacidade
            </Link>.
          </p>
        </div>
      </main>
    </div>
  );
}

export default DiagnosticoRapidoPage;

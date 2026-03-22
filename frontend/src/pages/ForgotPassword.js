import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Phone, Mail, Lock, CheckCircle2, 
  Loader2, RefreshCw, AlertTriangle, Shield
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import axios from 'axios';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

const API = process.env.REACT_APP_BACKEND_URL;

function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: email, 2: phone verify, 3: sms code, 4: success
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [phoneLast2, setPhoneLast2] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [smsCode, setSmsCode] = useState(['', '', '', '']);
  const [resetToken, setResetToken] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  
  const codeInputRefs = [useRef(), useRef(), useRef(), useRef()];

  // Timer for resend
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  // Step 1: Submit email to get phone hint
  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/api/auth/forgot-password/init`, { email });
      setPhoneLast2(response.data.phone_last_2);
      setStep(2);
      toast.success('Email encontrado!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Email não encontrado no sistema');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify phone last 4 digits
  const handlePhoneVerify = async (e) => {
    e.preventDefault();
    
    if (phoneDigits.length !== 4) {
      toast.error('Digite os 4 últimos dígitos do celular');
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/api/auth/forgot-password/verify-phone`, {
        email,
        phone_last_4: phoneDigits
      });
      
      setResetToken(response.data.reset_token);
      setResendTimer(60);
      setStep(3);
      toast.success('Código SMS enviado!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Dígitos incorretos');
    } finally {
      setLoading(false);
    }
  };

  // Handle SMS code input
  const handleCodeChange = (index, value) => {
    if (value.length > 1) return;
    
    const newCode = [...smsCode];
    newCode[index] = value;
    setSmsCode(newCode);
    
    // Auto-focus next input
    if (value && index < 3) {
      codeInputRefs[index + 1].current?.focus();
    }
    
    // Auto-submit when complete
    if (newCode.every(d => d !== '') && index === 3) {
      verifyCode(newCode.join(''));
    }
  };

  // Handle backspace
  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !smsCode[index] && index > 0) {
      codeInputRefs[index - 1].current?.focus();
    }
  };

  // Step 3: Verify SMS code
  const verifyCode = async (code) => {
    setLoading(true);
    
    try {
      await axios.post(`${API}/api/auth/forgot-password/verify-code`, {
        email,
        reset_token: resetToken,
        code
      });
      
      setStep(4);
      toast.success('Código verificado! Email de reset enviado.');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Código inválido');
      setSmsCode(['', '', '', '']);
      codeInputRefs[0].current?.focus();
    } finally {
      setLoading(false);
    }
  };

  // Resend SMS code
  const handleResendCode = async () => {
    if (resendTimer > 0) return;
    
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/api/auth/forgot-password/resend-code`, {
        email,
        reset_token: resetToken
      });
      
      setResetToken(response.data.reset_token);
      setResendTimer(60);
      setSmsCode(['', '', '', '']);
      toast.success('Novo código enviado!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao reenviar código');
    } finally {
      setLoading(false);
    }
  };

  // Resend email
  const handleResendEmail = async () => {
    setLoading(true);
    
    try {
      await axios.post(`${API}/api/auth/forgot-password/resend-email`, {
        email,
        reset_token: resetToken
      });
      
      toast.success('Email reenviado!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao reenviar email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900" data-testid="forgot-password-page">
      <PublicNavbar />
      
      <div className="pt-24 pb-16 px-4">
        <div className="max-w-md mx-auto">
          {/* Back link */}
          <Link 
            to="/login" 
            className="inline-flex items-center text-slate-400 hover:text-white mb-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar para login
          </Link>

          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
            {/* Step 1: Email */}
            {step === 1 && (
              <>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Mail className="w-8 h-8 text-teal-400" />
                  </div>
                  <h1 className="text-2xl font-bold text-white mb-2">Esqueceu sua senha?</h1>
                  <p className="text-slate-400">Digite seu email para iniciar a recuperação</p>
                </div>

                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  <div>
                    <Label className="text-slate-300">E-mail</Label>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="seu@email.com"
                      className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      data-testid="forgot-email-input"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white"
                    data-testid="forgot-email-submit"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Continuar'}
                  </Button>
                </form>
              </>
            )}

            {/* Step 2: Phone verification */}
            {step === 2 && (
              <>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Phone className="w-8 h-8 text-blue-400" />
                  </div>
                  <h1 className="text-2xl font-bold text-white mb-2">Verificação de segurança</h1>
                  <p className="text-slate-400">
                    Seu celular cadastrado termina em <span className="text-white font-bold">**{phoneLast2}</span>
                  </p>
                </div>

                <form onSubmit={handlePhoneVerify} className="space-y-4">
                  <div>
                    <Label className="text-slate-300">Digite os 4 últimos dígitos do seu celular</Label>
                    <p className="text-slate-500 text-sm mb-2">
                      Inclua os 2 dígitos mostrados acima
                    </p>
                    <Input
                      type="text"
                      value={phoneDigits}
                      onChange={(e) => setPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      required
                      maxLength={4}
                      placeholder="0000"
                      className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 text-center text-2xl tracking-widest"
                      data-testid="forgot-phone-input"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={loading || phoneDigits.length !== 4}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white"
                    data-testid="forgot-phone-submit"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enviar código SMS'}
                  </Button>

                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="w-full text-slate-400 hover:text-white text-sm"
                  >
                    Usar outro email
                  </button>
                </form>
              </>
            )}

            {/* Step 3: SMS code */}
            {step === 3 && (
              <>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Shield className="w-8 h-8 text-purple-400" />
                  </div>
                  <h1 className="text-2xl font-bold text-white mb-2">Digite o código</h1>
                  <p className="text-slate-400">
                    Enviamos um código de 4 dígitos para seu celular
                  </p>
                </div>

                <div className="space-y-6">
                  {/* Code inputs */}
                  <div className="flex justify-center gap-3">
                    {smsCode.map((digit, index) => (
                      <Input
                        key={index}
                        ref={codeInputRefs[index]}
                        type="text"
                        value={digit}
                        onChange={(e) => handleCodeChange(index, e.target.value.replace(/\D/g, ''))}
                        onKeyDown={(e) => handleKeyDown(index, e)}
                        maxLength={1}
                        className="w-14 h-14 text-center text-2xl bg-slate-700 border-slate-600 text-white"
                        data-testid={`sms-code-${index}`}
                      />
                    ))}
                  </div>

                  {loading && (
                    <div className="flex justify-center">
                      <Loader2 className="w-6 h-6 text-teal-400 animate-spin" />
                    </div>
                  )}

                  {/* Resend options */}
                  <div className="space-y-3 pt-4 border-t border-slate-700">
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={resendTimer > 0 || loading}
                      className={`w-full flex items-center justify-center gap-2 text-sm ${
                        resendTimer > 0 ? 'text-slate-500' : 'text-teal-400 hover:text-teal-300'
                      }`}
                      data-testid="resend-code-btn"
                    >
                      <RefreshCw className="w-4 h-4" />
                      {resendTimer > 0 ? `Reenviar código em ${resendTimer}s` : 'Reenviar código'}
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Step 4: Success */}
            {step === 4 && (
              <>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-8 h-8 text-green-400" />
                  </div>
                  <h1 className="text-2xl font-bold text-white mb-2">Email enviado!</h1>
                  <p className="text-slate-400">
                    Enviamos um link para criar uma nova senha para <span className="text-white">{email}</span>
                  </p>
                </div>

                <div className="bg-teal-500/10 border border-teal-500/30 rounded-lg p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-teal-400 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-slate-300">
                      <p className="font-medium text-white mb-1">Requisitos da nova senha:</p>
                      <ul className="space-y-1 text-slate-400">
                        <li>• Pelo menos 1 letra maiúscula</li>
                        <li>• Pelo menos 1 letra minúscula</li>
                        <li>• Pelo menos 4 números</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <Button
                    onClick={() => navigate('/login')}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white"
                  >
                    Voltar para login
                  </Button>
                  
                  <button
                    type="button"
                    onClick={handleResendEmail}
                    disabled={loading}
                    className="w-full text-teal-400 hover:text-teal-300 text-sm flex items-center justify-center gap-2"
                    data-testid="resend-email-btn"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    Reenviar email
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Security note */}
          <div className="mt-6 text-center">
            <p className="text-slate-500 text-sm">
              <Shield className="w-4 h-4 inline mr-1" />
              Sistema de segurança que protege seus dados empresariais
            </p>
          </div>
        </div>
      </div>
      
      <PublicFooter />
    </div>
  );
}

export default ForgotPassword;

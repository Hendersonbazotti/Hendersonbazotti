import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  ArrowLeft, Mail, Lock, CheckCircle2, Eye, EyeOff, 
  Phone, Shield, AlertTriangle, Smartphone 
} from 'lucide-react';
import axios from 'axios';
import { NR1Logo } from '@/components/NR1Logo';

const API = process.env.REACT_APP_BACKEND_URL;

// Password validation
const validatePassword = (password) => {
  const errors = [];
  if (password.length < 6) errors.push('Mínimo 6 caracteres');
  if (!/[A-Z]/.test(password)) errors.push('Uma letra maiúscula');
  if (!/[a-z]/.test(password)) errors.push('Uma letra minúscula');
  if (!/[0-9]/.test(password)) errors.push('Um número');
  return errors;
};

function RedefinirSenhaPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  
  // Steps: 1-email, 2-phone_verify, 3-sms_code, 4-email_sent, 5-new_password
  const [step, setStep] = useState(token ? 5 : 1);
  
  // Step 1 - Email verification
  const [email, setEmail] = useState('');
  const [phoneHint, setPhoneHint] = useState('');
  const [resetToken, setResetToken] = useState('');
  
  // Step 2 - Phone last 4 digits
  const [phoneLast4, setPhoneLast4] = useState(['', '', '', '']);
  const phone4Refs = [useRef(), useRef(), useRef(), useRef()];
  
  // Step 3 - SMS Code
  const [smsCode, setSmsCode] = useState(['', '', '', '']);
  const smsRefs = [useRef(), useRef(), useRef(), useRef()];
  const [canResend, setCanResend] = useState(false);
  const [resendTimer, setResendTimer] = useState(60);
  
  // Step 5 - New Password
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  // Resend timer
  useEffect(() => {
    if (step === 3 && resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    } else if (resendTimer === 0) {
      setCanResend(true);
    }
  }, [step, resendTimer]);

  // Auto focus on phone inputs
  const handlePhoneInput = (index, value) => {
    if (value.length > 1) return;
    const newPhone = [...phoneLast4];
    newPhone[index] = value;
    setPhoneLast4(newPhone);
    
    // Auto focus next
    if (value && index < 3) {
      phone4Refs[index + 1].current?.focus();
    }
  };

  // Auto focus on SMS code inputs
  const handleSmsInput = (index, value) => {
    if (value.length > 1) return;
    const newCode = [...smsCode];
    newCode[index] = value;
    setSmsCode(newCode);
    
    // Auto focus next
    if (value && index < 3) {
      smsRefs[index + 1].current?.focus();
    }
  };

  // Step 1: Verify email exists
  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/api/auth/forgot-password/init`, { email });
      
      if (response.data?.phone_last_2) {
        setPhoneHint(response.data.phone_last_2);
        setStep(2);
        toast.success('Email encontrado! Verifique seu telefone.');
      }
    } catch (error) {
      console.error('Error:', error);
      const detail = error.response?.data?.detail;
      if (detail === 'Email não encontrado') {
        toast.error('Email não cadastrado no sistema');
      } else if (detail?.includes('Celular não cadastrado')) {
        toast.error('Celular não cadastrado. Contate o administrador.');
      } else {
        toast.error('Email não encontrado no sistema');
      }
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify phone last 4 digits
  const handleVerifyPhone = async (e) => {
    e.preventDefault();
    const phone4 = phoneLast4.join('');
    
    if (phone4.length !== 4) {
      toast.error('Digite os 4 últimos dígitos do telefone');
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/api/auth/forgot-password/verify-phone`, { 
        email, 
        phone_last_4: phone4 
      });
      
      if (response.data?.success) {
        setResetToken(response.data.reset_token);
        setStep(3);
        setResendTimer(60);
        setCanResend(false);
        toast.success('Código SMS enviado para seu celular!');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Número de telefone incorreto');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Verify SMS code
  const handleVerifySmsCode = async (e) => {
    e.preventDefault();
    const code = smsCode.join('');
    
    if (code.length !== 4) {
      toast.error('Digite o código de 4 dígitos');
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/api/auth/forgot-password/verify-code`, { 
        email, 
        reset_token: resetToken,
        code 
      });
      
      if (response.data?.success) {
        setStep(4);
        toast.success('Código verificado! Enviando link por email...');
        
        // Automatically send reset email
        setTimeout(async () => {
          try {
            await axios.post(`${API}/api/auth/forgot-password/send-link`, { 
              email, 
              reset_token: resetToken 
            });
            toast.success('Link enviado para seu email!');
          } catch (err) {
            console.error('Error sending link:', err);
          }
        }, 1000);
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Código inválido ou expirado');
    } finally {
      setLoading(false);
    }
  };

  // Resend SMS code
  const handleResendCode = async () => {
    setLoading(true);
    try {
      await axios.post(`${API}/api/auth/forgot-password/resend`, { 
        email, 
        reset_token: resetToken 
      });
      setResendTimer(60);
      setCanResend(false);
      setSmsCode(['', '', '', '']);
      toast.success('Novo código enviado!');
    } catch (error) {
      toast.error('Erro ao reenviar código');
    } finally {
      setLoading(false);
    }
  };

  // Step 5: Reset password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    
    const errors = validatePassword(newPassword);
    if (errors.length > 0) {
      setPasswordErrors(errors);
      toast.error('Senha não atende aos requisitos');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      toast.error('Senhas não conferem');
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/api/auth/reset-password`, {
        token,
        new_password: newPassword
      });
      
      if (response.data?.success) {
        setResetSuccess(true);
        toast.success('Senha alterada com sucesso!');
        setTimeout(() => navigate('/login'), 3000);
      } else {
        toast.error('Erro ao redefinir senha. Token pode estar expirado.');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao redefinir senha. Solicite um novo link.');
    } finally {
      setLoading(false);
    }
  };

  // Password strength
  const getPasswordStrength = () => {
    const errors = validatePassword(newPassword);
    if (newPassword.length === 0) return { level: 0, text: '', color: '' };
    if (errors.length >= 3) return { level: 1, text: 'Fraca', color: 'bg-red-500' };
    if (errors.length >= 2) return { level: 2, text: 'Média', color: 'bg-yellow-500' };
    if (errors.length >= 1) return { level: 3, text: 'Boa', color: 'bg-blue-500' };
    return { level: 4, text: 'Forte', color: 'bg-green-500' };
  };

  const strength = getPasswordStrength();

  // Success screen
  if (resetSuccess) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="h-8 w-8 text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Senha Alterada!</h2>
            <p className="text-slate-400 mb-6">
              Sua senha foi redefinida com sucesso. Você será redirecionado para o login.
            </p>
            <Link to="/login">
              <Button className="bg-teal-600 hover:bg-teal-700">
                Ir para Login
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Step 5: New password form (when has token)
  if (step === 5 && token) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2 mb-6">
              <img src="/logo-nr1-social.png" alt="NR-1 SOCIAL" className="h-10 w-auto" />
              <span className="text-xl font-bold text-white">NR-1 SOCIAL</span>
            </Link>
            <h1 className="text-2xl font-bold text-white">Criar Nova Senha</h1>
            <p className="text-slate-400 mt-2">Digite sua nova senha abaixo</p>
          </div>

          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
            <form onSubmit={handleResetPassword} className="space-y-6">
              <div>
                <Label className="text-slate-300">Nova Senha</Label>
                <div className="relative mt-1">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setPasswordErrors(validatePassword(e.target.value));
                    }}
                    placeholder="Digite sua nova senha"
                    className="bg-slate-700 border-slate-600 text-white pr-10"
                    required
                    data-testid="new-password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                
                {/* Password strength bar */}
                {newPassword && (
                  <div className="mt-2">
                    <div className="flex gap-1 mb-1">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1 flex-1 rounded ${level <= strength.level ? strength.color : 'bg-slate-600'}`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-slate-400">Força: {strength.text}</p>
                  </div>
                )}

                {/* Password requirements */}
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-slate-500">Requisitos obrigatórios:</p>
                  {[
                    { text: 'Mínimo 6 caracteres', valid: newPassword.length >= 6 },
                    { text: 'Uma letra maiúscula', valid: /[A-Z]/.test(newPassword) },
                    { text: 'Uma letra minúscula', valid: /[a-z]/.test(newPassword) },
                    { text: 'Um número', valid: /[0-9]/.test(newPassword) }
                  ].map((req, i) => (
                    <p key={i} className={`text-xs flex items-center gap-1 ${req.valid ? 'text-green-400' : 'text-slate-500'}`}>
                      <CheckCircle2 className={`h-3 w-3 ${req.valid ? 'opacity-100' : 'opacity-30'}`} />
                      {req.text}
                    </p>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-slate-300">Confirmar Senha</Label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a nova senha"
                  className="mt-1 bg-slate-700 border-slate-600 text-white"
                  required
                  data-testid="confirm-password-input"
                />
                {confirmPassword && newPassword !== confirmPassword && (
                  <p className="text-xs text-red-400 mt-1">Senhas não conferem</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loading || passwordErrors.length > 0 || newPassword !== confirmPassword}
                className="w-full bg-teal-600 hover:bg-teal-700"
                data-testid="save-password-btn"
              >
                {loading ? 'Salvando...' : 'Salvar Nova Senha'}
              </Button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Step 4: Email sent confirmation
  if (step === 4) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
            <div className="w-16 h-16 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail className="h-8 w-8 text-teal-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Link Enviado!</h2>
            <p className="text-slate-400 mb-4">
              Enviamos o link de redefinição para:
            </p>
            <p className="text-teal-400 font-mono text-lg mb-6">{email}</p>
            <p className="text-sm text-slate-500 mb-6">
              Verifique sua caixa de entrada e spam. O link expira em 1 hora.
            </p>
            <Link to="/login" className="block">
              <Button className="w-full bg-teal-600 hover:bg-teal-700">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar ao Login
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Step 3: SMS Code verification
  if (step === 3) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2 mb-6">
              <img src="/logo-nr1-social.png" alt="NR-1 SOCIAL" className="h-10 w-auto" />
              <span className="text-xl font-bold text-white">NR-1 SOCIAL</span>
            </Link>
            <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Smartphone className="h-8 w-8 text-blue-400" />
            </div>
            <h1 className="text-2xl font-bold text-white">Código SMS</h1>
            <p className="text-slate-400 mt-2">
              Digite o código de 4 dígitos enviado para seu celular
            </p>
          </div>

          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
            <form onSubmit={handleVerifySmsCode} className="space-y-6">
              {/* 4 digit code inputs */}
              <div className="flex justify-center gap-3">
                {smsCode.map((digit, index) => (
                  <Input
                    key={index}
                    ref={smsRefs[index]}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleSmsInput(index, e.target.value.replace(/\D/g, ''))}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !digit && index > 0) {
                        smsRefs[index - 1].current?.focus();
                      }
                    }}
                    className="w-14 h-14 text-center text-2xl font-bold bg-slate-700 border-slate-600 text-white"
                    data-testid={`sms-code-${index}`}
                  />
                ))}
              </div>

              <Button
                type="submit"
                disabled={loading || smsCode.join('').length !== 4}
                className="w-full bg-teal-600 hover:bg-teal-700"
                data-testid="verify-sms-btn"
              >
                {loading ? 'Verificando...' : 'Verificar Código'}
              </Button>

              <div className="text-center">
                {canResend ? (
                  <button
                    type="button"
                    onClick={handleResendCode}
                    className="text-teal-400 hover:text-teal-300 text-sm"
                    disabled={loading}
                  >
                    Reenviar código
                  </button>
                ) : (
                  <p className="text-slate-500 text-sm">
                    Reenviar em {resendTimer}s
                  </p>
                )}
              </div>
            </form>

            <div className="mt-6 pt-6 border-t border-slate-700">
              <button
                onClick={() => { setStep(1); setSmsCode(['', '', '', '']); }}
                className="flex items-center justify-center gap-2 w-full text-slate-400 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar ao início
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Phone last 4 digits verification
  if (step === 2) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2 mb-6">
              <img src="/logo-nr1-social.png" alt="NR-1 SOCIAL" className="h-10 w-auto" />
              <span className="text-xl font-bold text-white">NR-1 SOCIAL</span>
            </Link>
            <div className="w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Phone className="h-8 w-8 text-amber-400" />
            </div>
            <h1 className="text-2xl font-bold text-white">Verificação de Segurança</h1>
            <p className="text-slate-400 mt-2">
              Para sua segurança, confirme o telefone cadastrado
            </p>
          </div>

          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
            {/* Phone hint */}
            <div className="bg-slate-700/50 rounded-lg p-4 mb-6 text-center">
              <p className="text-slate-400 text-sm mb-2">Telefone cadastrado termina em:</p>
              <p className="text-3xl font-mono font-bold text-white">
                ** **** **{phoneHint}
              </p>
            </div>

            <form onSubmit={handleVerifyPhone} className="space-y-6">
              <div>
                <Label className="text-slate-300 text-center block mb-4">
                  Digite os 4 últimos dígitos do seu telefone
                </Label>
                
                {/* 4 digit phone inputs */}
                <div className="flex justify-center gap-3">
                  {phoneLast4.map((digit, index) => (
                    <Input
                      key={index}
                      ref={phone4Refs[index]}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handlePhoneInput(index, e.target.value.replace(/\D/g, ''))}
                      onKeyDown={(e) => {
                        if (e.key === 'Backspace' && !digit && index > 0) {
                          phone4Refs[index - 1].current?.focus();
                        }
                      }}
                      className="w-14 h-14 text-center text-2xl font-bold bg-slate-700 border-slate-600 text-white"
                      data-testid={`phone-digit-${index}`}
                    />
                  ))}
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading || phoneLast4.join('').length !== 4}
                className="w-full bg-teal-600 hover:bg-teal-700"
                data-testid="verify-phone-btn"
              >
                {loading ? 'Verificando...' : 'Continuar'}
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-slate-700">
              <button
                onClick={() => { setStep(1); setPhoneLast4(['', '', '', '']); }}
                className="flex items-center justify-center gap-2 w-full text-slate-400 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Step 1: Email request form
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <img src="/logo-nr1-social.png" alt="NR-1 SOCIAL" className="h-10 w-auto" />
            <span className="text-xl font-bold text-white">NR-1 SOCIAL</span>
          </Link>
          <h1 className="text-2xl font-bold text-white">Redefinir Senha</h1>
          <p className="text-slate-400 mt-2">
            Recupere o acesso à sua conta
          </p>
        </div>

        {/* Security info */}
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-amber-300 font-medium text-sm">Processo Seguro</p>
              <p className="text-amber-200/70 text-xs mt-1">
                Para sua segurança, você precisará confirmar seu telefone cadastrado 
                e receberá um código SMS antes de redefinir a senha.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
          <form onSubmit={handleVerifyEmail} className="space-y-6">
            <div>
              <Label className="text-slate-300">Email Cadastrado</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="mt-1 bg-slate-700 border-slate-600 text-white"
                required
                data-testid="email-input"
              />
              <p className="text-xs text-slate-500 mt-2">
                Digite o email que você usa para acessar a plataforma
              </p>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-teal-600 hover:bg-teal-700"
              data-testid="continue-btn"
            >
              {loading ? 'Verificando...' : 'Continuar'}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-700">
            <Link to="/login" className="flex items-center justify-center gap-2 text-slate-400 hover:text-white">
              <ArrowLeft className="h-4 w-4" />
              Voltar ao Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RedefinirSenhaPage;

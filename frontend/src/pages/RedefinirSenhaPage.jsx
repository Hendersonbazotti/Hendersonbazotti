import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Mail, Lock, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import axios from 'axios';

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
  
  // State for email request
  const [email, setEmail] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState('');
  
  // State for password reset
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  // Mask email for display (j***@g***.com)
  const maskEmail = (email) => {
    const [user, domain] = email.split('@');
    const [domainName, ext] = domain.split('.');
    const maskedUser = user.charAt(0) + '***' + user.charAt(user.length - 1);
    const maskedDomain = domainName.charAt(0) + '***';
    return `${maskedUser}@${maskedDomain}.${ext}`;
  };

  // Handle email submission
  const handleSendEmail = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/api/auth/forgot-password`, { email });
      
      if (response.data?.success) {
        setEmailSent(true);
        setMaskedEmail(maskEmail(email));
        toast.success('Email de recuperação enviado!');
      } else {
        toast.error('Email não encontrado no sistema');
      }
    } catch (error) {
      console.error('Error:', error);
      // Still show success for security (don't reveal if email exists)
      setEmailSent(true);
      setMaskedEmail(maskEmail(email));
      toast.success('Se o email estiver cadastrado, você receberá as instruções');
    } finally {
      setLoading(false);
    }
  };

  // Handle password reset
  const handleResetPassword = async (e) => {
    e.preventDefault();
    
    // Validate password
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

  // Password strength indicator
  const getPasswordStrength = () => {
    const errors = validatePassword(newPassword);
    if (newPassword.length === 0) return { level: 0, text: '', color: '' };
    if (errors.length >= 3) return { level: 1, text: 'Fraca', color: 'bg-red-500' };
    if (errors.length >= 2) return { level: 2, text: 'Média', color: 'bg-yellow-500' };
    if (errors.length >= 1) return { level: 3, text: 'Boa', color: 'bg-blue-500' };
    return { level: 4, text: 'Forte', color: 'bg-green-500' };
  };

  const strength = getPasswordStrength();

  // If has token, show password reset form
  if (token) {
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
                  <p className="text-xs text-slate-500">Requisitos:</p>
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
                />
                {confirmPassword && newPassword !== confirmPassword && (
                  <p className="text-xs text-red-400 mt-1">Senhas não conferem</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loading || passwordErrors.length > 0 || newPassword !== confirmPassword}
                className="w-full bg-teal-600 hover:bg-teal-700"
              >
                {loading ? 'Salvando...' : 'Salvar Nova Senha'}
              </Button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Email sent confirmation
  if (emailSent) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
            <div className="w-16 h-16 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail className="h-8 w-8 text-teal-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Email Enviado!</h2>
            <p className="text-slate-400 mb-4">
              Enviamos as instruções de recuperação para:
            </p>
            <p className="text-teal-400 font-mono text-lg mb-6">{maskedEmail}</p>
            <p className="text-sm text-slate-500 mb-6">
              Verifique sua caixa de entrada e spam. O link expira em 1 hora.
            </p>
            <div className="space-y-3">
              <Button
                variant="outline"
                onClick={() => setEmailSent(false)}
                className="w-full border-slate-600 text-slate-300 hover:bg-slate-700"
              >
                Tentar outro email
              </Button>
              <Link to="/login" className="block">
                <Button variant="ghost" className="w-full text-slate-400 hover:text-white">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar ao Login
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Email request form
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
            Digite o email cadastrado para receber o link de recuperação
          </p>
        </div>

        <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
          <form onSubmit={handleSendEmail} className="space-y-6">
            <div>
              <Label className="text-slate-300">Email Cadastrado</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="mt-1 bg-slate-700 border-slate-600 text-white"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-teal-600 hover:bg-teal-700"
            >
              {loading ? 'Enviando...' : 'Enviar Link de Recuperação'}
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

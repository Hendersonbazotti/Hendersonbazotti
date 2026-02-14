import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  UserPlus, CheckCircle2, Eye, EyeOff, Building2, 
  Shield, Users, AlertTriangle, Loader2 
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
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

const ROLE_LABELS = {
  rh: { label: 'RH', icon: Users, color: 'text-blue-400' },
  ouvidoria: { label: 'Ouvidoria', icon: Shield, color: 'text-amber-400' },
  admin_empresa: { label: 'Administrador', icon: Shield, color: 'text-purple-400' },
};

function AceitarConvitePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { login } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [inviteData, setInviteData] = useState(null);
  const [error, setError] = useState(null);
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (token) {
      fetchInviteDetails();
    } else {
      setError('Token de convite não encontrado');
      setLoading(false);
    }
  }, [token]);

  const fetchInviteDetails = async () => {
    try {
      const res = await axios.get(`${API}/api/auth/invite/${token}`);
      setInviteData(res.data);
    } catch (error) {
      console.error('Error:', error);
      const detail = error.response?.data?.detail || 'Convite inválido ou expirado';
      setError(detail);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const errors = validatePassword(password);
    if (errors.length > 0) {
      setPasswordErrors(errors);
      toast.error('Senha não atende aos requisitos');
      return;
    }
    
    if (password !== confirmPassword) {
      toast.error('Senhas não conferem');
      return;
    }
    
    setSubmitting(true);
    
    try {
      const res = await axios.post(`${API}/api/auth/accept-invite`, {
        token,
        password
      });
      
      if (res.data?.success) {
        setSuccess(true);
        toast.success('Conta criada com sucesso!');
        
        // Auto-login
        if (res.data.access_token) {
          localStorage.setItem('token', res.data.access_token);
          axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.access_token}`;
          
          // Redirect based on role
          setTimeout(() => {
            const role = res.data.user?.role?.toLowerCase();
            if (role === 'ouvidoria') {
              window.location.href = '/dashboard/ouvidoria';
            } else {
              window.location.href = '/dashboard/empresa';
            }
          }, 2000);
        }
      }
    } catch (error) {
      console.error('Error:', error);
      const detail = error.response?.data?.detail || 'Erro ao criar conta';
      toast.error(detail);
    } finally {
      setSubmitting(false);
    }
  };

  // Password strength
  const getPasswordStrength = () => {
    const errors = validatePassword(password);
    if (password.length === 0) return { level: 0, text: '', color: '' };
    if (errors.length >= 3) return { level: 1, text: 'Fraca', color: 'bg-red-500' };
    if (errors.length >= 2) return { level: 2, text: 'Média', color: 'bg-yellow-500' };
    if (errors.length >= 1) return { level: 3, text: 'Boa', color: 'bg-blue-500' };
    return { level: 4, text: 'Forte', color: 'bg-green-500' };
  };

  const strength = getPasswordStrength();

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-teal-400 mx-auto mb-4" />
          <p className="text-slate-400">Carregando convite...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-slate-800/50 border border-red-500/30 rounded-2xl p-8 text-center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="h-8 w-8 text-red-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Convite Inválido</h2>
            <p className="text-slate-400 mb-6">{error}</p>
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

  // Success state
  if (success) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-slate-800/50 border border-green-500/30 rounded-2xl p-8 text-center">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="h-8 w-8 text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Conta Criada!</h2>
            <p className="text-slate-400 mb-2">
              Bem-vindo(a) à plataforma NR-1 SOCIAL!
            </p>
            <p className="text-slate-500 text-sm">
              Você será redirecionado em instantes...
            </p>
          </div>
        </div>
      </div>
    );
  }

  const roleConfig = ROLE_LABELS[inviteData?.role] || ROLE_LABELS.rh;
  const RoleIcon = roleConfig.icon;

  // Form
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4 py-8">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <img src="/logo-nr1-social.png" alt="NR-1 SOCIAL" className="h-10 w-auto" />
            <span className="text-xl font-bold text-white">NR-1 SOCIAL</span>
          </Link>
          <div className="w-16 h-16 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <UserPlus className="h-8 w-8 text-teal-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">Aceitar Convite</h1>
          <p className="text-slate-400 mt-2">
            Crie sua senha para acessar a plataforma
          </p>
        </div>

        {/* Invite Details Card */}
        <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center">
              <Building2 className="h-5 w-5 text-teal-400" />
            </div>
            <div>
              <p className="text-white font-medium">{inviteData?.company_name}</p>
              <p className="text-slate-400 text-sm">Empresa</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-700">
            <div>
              <p className="text-slate-500 text-xs">Seu nome</p>
              <p className="text-white text-sm font-medium">{inviteData?.name}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Função</p>
              <div className="flex items-center gap-1">
                <RoleIcon className={`h-4 w-4 ${roleConfig.color}`} />
                <p className="text-white text-sm font-medium">{roleConfig.label}</p>
              </div>
            </div>
            <div className="col-span-2">
              <p className="text-slate-500 text-xs">Email</p>
              <p className="text-white text-sm">{inviteData?.email}</p>
            </div>
          </div>
          {inviteData?.invited_by && (
            <p className="text-slate-500 text-xs mt-3 pt-3 border-t border-slate-700">
              Convidado por: {inviteData.invited_by}
            </p>
          )}
        </div>

        <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label className="text-slate-300">Criar Senha</Label>
              <div className="relative mt-1">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordErrors(validatePassword(e.target.value));
                  }}
                  placeholder="Digite sua senha"
                  className="bg-slate-700 border-slate-600 text-white pr-10"
                  required
                  data-testid="password-input"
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
              {password && (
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
                  { text: 'Mínimo 6 caracteres', valid: password.length >= 6 },
                  { text: 'Uma letra maiúscula', valid: /[A-Z]/.test(password) },
                  { text: 'Uma letra minúscula', valid: /[a-z]/.test(password) },
                  { text: 'Um número', valid: /[0-9]/.test(password) }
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
                placeholder="Repita a senha"
                className="mt-1 bg-slate-700 border-slate-600 text-white"
                required
                data-testid="confirm-password-input"
              />
              {confirmPassword && password !== confirmPassword && (
                <p className="text-xs text-red-400 mt-1">Senhas não conferem</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={submitting || passwordErrors.length > 0 || password !== confirmPassword}
              className="w-full bg-teal-600 hover:bg-teal-700"
              data-testid="create-account-btn"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Criando conta...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Criar Minha Conta
                </>
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-slate-500 text-sm mt-6">
          Já tem uma conta?{' '}
          <Link to="/login" className="text-teal-400 hover:text-teal-300">
            Faça login
          </Link>
        </p>
      </div>
    </div>
  );
}

export default AceitarConvitePage;

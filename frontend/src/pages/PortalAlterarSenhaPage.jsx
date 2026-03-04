import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, Shield, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import axios from 'axios';
import { NR1Logo } from '@/components/NR1Logo';

const API = process.env.REACT_APP_BACKEND_URL;

export default function PortalAlterarSenhaPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showSenhaAtual, setShowSenhaAtual] = useState(false);
  const [showNovaSenha, setShowNovaSenha] = useState(false);
  const [showConfirmar, setShowConfirmar] = useState(false);
  const [colaborador, setColaborador] = useState(null);
  
  const [formData, setFormData] = useState({
    senhaAtual: '',
    novaSenha: '',
    confirmarSenha: ''
  });

  // Validações de senha
  const validacoes = {
    minLength: formData.novaSenha.length >= 8,
    hasUpper: /[A-Z]/.test(formData.novaSenha),
    hasLower: /[a-z]/.test(formData.novaSenha),
    hasNumber: /[0-9]/.test(formData.novaSenha),
    match: formData.novaSenha === formData.confirmarSenha && formData.confirmarSenha !== ''
  };

  const senhaValida = validacoes.minLength && validacoes.match;

  useEffect(() => {
    // Verificar se existe colaborador logado
    const colabData = localStorage.getItem('portal_colaborador');
    const mustChange = localStorage.getItem('portal_must_change_password');
    const tempPassword = localStorage.getItem('portal_temp_password');
    
    if (!colabData) {
      toast.error('Sessão expirada. Faça login novamente.');
      navigate('/portal-colaborador');
      return;
    }
    
    const colab = JSON.parse(colabData);
    setColaborador(colab);
    
    // Se tiver senha temporária salva, preencher automaticamente
    if (tempPassword) {
      setFormData(prev => ({ ...prev, senhaAtual: tempPassword }));
    }
    
    // Se não for troca obrigatória e não tiver vindo do login, pode ser alteração voluntária
    if (!mustChange && !tempPassword) {
      // Alteração voluntária - permitir acesso
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.senhaAtual) {
      toast.error('Digite sua senha atual');
      return;
    }
    
    if (!senhaValida) {
      toast.error('Verifique os requisitos da nova senha');
      return;
    }
    
    if (formData.novaSenha === formData.senhaAtual) {
      toast.error('A nova senha deve ser diferente da atual');
      return;
    }
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/api/portal-colaborador/alterar-senha`, {
        colaborador_id: colaborador.id,
        senha_atual: formData.senhaAtual,
        nova_senha: formData.novaSenha,
        confirmar_senha: formData.confirmarSenha
      });
      
      if (response.data.success) {
        // Limpar flags temporárias
        localStorage.removeItem('portal_must_change_password');
        localStorage.removeItem('portal_temp_password');
        
        toast.success('Senha alterada com sucesso!');
        navigate('/portal-colaborador/home');
      }
    } catch (error) {
      const msg = error.response?.data?.detail || 'Erro ao alterar senha';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('portal_colaborador');
    localStorage.removeItem('portal_token');
    localStorage.removeItem('portal_must_change_password');
    localStorage.removeItem('portal_temp_password');
    navigate('/portal-colaborador');
  };

  if (!colaborador) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <NR1Logo textColor="text-white" />
          <div className="text-white text-sm">
            Portal do Colaborador
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-12">
        <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-sm">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mb-2">
              <Shield className="w-8 h-8 text-amber-400" />
            </div>
            <CardTitle className="text-white text-2xl">Alterar Senha</CardTitle>
            <CardDescription className="text-slate-400">
              {localStorage.getItem('portal_must_change_password') 
                ? 'Para sua segurança, você precisa criar uma nova senha antes de continuar.'
                : 'Atualize sua senha de acesso ao portal.'
              }
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <Alert className="mb-6 bg-amber-500/10 border-amber-500/30">
              <AlertCircle className="h-4 w-4 text-amber-400" />
              <AlertDescription className="text-amber-200 text-sm">
                Olá, <strong>{colaborador.nome_completo}</strong>!<br/>
                Crie uma senha segura e diferente da provisória.
              </AlertDescription>
            </Alert>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Senha Atual */}
              <div>
                <Label className="text-slate-300">Senha Atual *</Label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    type={showSenhaAtual ? 'text' : 'password'}
                    value={formData.senhaAtual}
                    onChange={(e) => setFormData({...formData, senhaAtual: e.target.value})}
                    placeholder="Digite a senha atual"
                    className="pl-10 pr-10 bg-slate-900 border-slate-600 text-white"
                    data-testid="senha-atual"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSenhaAtual(!showSenhaAtual)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showSenhaAtual ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Nova Senha */}
              <div>
                <Label className="text-slate-300">Nova Senha *</Label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    type={showNovaSenha ? 'text' : 'password'}
                    value={formData.novaSenha}
                    onChange={(e) => setFormData({...formData, novaSenha: e.target.value})}
                    placeholder="Digite a nova senha"
                    className="pl-10 pr-10 bg-slate-900 border-slate-600 text-white"
                    data-testid="nova-senha"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNovaSenha(!showNovaSenha)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showNovaSenha ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirmar Senha */}
              <div>
                <Label className="text-slate-300">Confirmar Nova Senha *</Label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    type={showConfirmar ? 'text' : 'password'}
                    value={formData.confirmarSenha}
                    onChange={(e) => setFormData({...formData, confirmarSenha: e.target.value})}
                    placeholder="Confirme a nova senha"
                    className="pl-10 pr-10 bg-slate-900 border-slate-600 text-white"
                    data-testid="confirmar-senha"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmar(!showConfirmar)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showConfirmar ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Requisitos da Senha */}
              <div className="p-3 bg-slate-900/50 rounded-lg space-y-2">
                <p className="text-xs text-slate-400 font-medium mb-2">Requisitos da senha:</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className={`flex items-center gap-1 ${validacoes.minLength ? 'text-green-400' : 'text-slate-500'}`}>
                    <CheckCircle2 className={`w-3 h-3 ${validacoes.minLength ? 'opacity-100' : 'opacity-50'}`} />
                    Mínimo 8 caracteres
                  </div>
                  <div className={`flex items-center gap-1 ${validacoes.hasUpper ? 'text-green-400' : 'text-slate-500'}`}>
                    <CheckCircle2 className={`w-3 h-3 ${validacoes.hasUpper ? 'opacity-100' : 'opacity-50'}`} />
                    Letra maiúscula
                  </div>
                  <div className={`flex items-center gap-1 ${validacoes.hasLower ? 'text-green-400' : 'text-slate-500'}`}>
                    <CheckCircle2 className={`w-3 h-3 ${validacoes.hasLower ? 'opacity-100' : 'opacity-50'}`} />
                    Letra minúscula
                  </div>
                  <div className={`flex items-center gap-1 ${validacoes.hasNumber ? 'text-green-400' : 'text-slate-500'}`}>
                    <CheckCircle2 className={`w-3 h-3 ${validacoes.hasNumber ? 'opacity-100' : 'opacity-50'}`} />
                    Número
                  </div>
                  <div className={`col-span-2 flex items-center gap-1 ${validacoes.match ? 'text-green-400' : 'text-slate-500'}`}>
                    <CheckCircle2 className={`w-3 h-3 ${validacoes.match ? 'opacity-100' : 'opacity-50'}`} />
                    Senhas conferem
                  </div>
                </div>
              </div>

              {/* Botões */}
              <div className="space-y-3 pt-2">
                <Button 
                  type="submit" 
                  className="w-full bg-teal-600 hover:bg-teal-700"
                  disabled={loading || !senhaValida}
                  data-testid="btn-alterar-senha"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Shield className="w-4 h-4 mr-2" />
                  )}
                  Alterar Senha
                </Button>
                
                {!localStorage.getItem('portal_must_change_password') && (
                  <Button 
                    type="button"
                    variant="outline"
                    className="w-full border-slate-600 text-slate-300 hover:bg-slate-800"
                    onClick={() => navigate('/portal-colaborador/home')}
                  >
                    Cancelar
                  </Button>
                )}
                
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-center text-sm text-slate-500 hover:text-slate-300 transition-colors"
                >
                  Sair e fazer novo login
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center text-slate-500 text-sm">
        © 2026 NR-1 SOCIAL - Todos os direitos reservados
      </footer>
    </div>
  );
}

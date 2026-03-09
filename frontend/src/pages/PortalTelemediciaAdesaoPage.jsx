import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Heart, ArrowLeft, CheckCircle2, AlertCircle, Loader2,
  FileText, User, CreditCard
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { NR1Logo } from '@/components/NR1Logo';
import { toast } from 'sonner';

export default function PortalTelemediciaAdesaoPage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [cadastroCompleto, setCadastroCompleto] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedData = localStorage.getItem('portal_colaborador');
    const token = localStorage.getItem('portal_token');
    
    if (!storedData || !token) {
      navigate('/portal-colaborador');
      return;
    }
    
    try {
      const data = JSON.parse(storedData);
      setColaborador(data);
      
      // TODO: Verificar se cadastro está completo via API
      // Por enquanto, simulamos verificando campos básicos
      const temDadosBasicos = data.nome_completo && data.email;
      setCadastroCompleto(temDadosBasicos);
      
    } catch (e) {
      navigate('/portal-colaborador');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const handleCompletarCadastro = () => {
    navigate('/portal-colaborador/meu-cadastro');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-rose-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-rose-50 to-white" data-testid="telemedicina-adesao-page">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/portal-colaborador/telemedicina">
                <Button variant="ghost" size="sm" className="text-slate-600 px-2">
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </Link>
              <h1 className="text-lg font-semibold text-slate-900">Adesão Telemedicina</h1>
            </div>
            <NR1Logo size="sm" textColor="text-slate-900" />
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center text-sm font-semibold">
                1
              </div>
              <span className="text-sm font-medium text-slate-900">Verificação</span>
            </div>
            <div className="flex-1 mx-4 h-1 bg-slate-200 rounded">
              <div className="h-1 bg-rose-500 rounded w-1/3" />
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-400 flex items-center justify-center text-sm font-semibold">
                2
              </div>
              <span className="text-sm text-slate-400">Confirmação</span>
            </div>
            <div className="flex-1 mx-4 h-1 bg-slate-200 rounded" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-400 flex items-center justify-center text-sm font-semibold">
                3
              </div>
              <span className="text-sm text-slate-400">Conclusão</span>
            </div>
          </div>
        </div>

        {/* Verificação de Cadastro */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-rose-600" />
              Verificação de Cadastro
            </CardTitle>
            <CardDescription>
              Para continuar com a adesão, precisamos verificar seus dados cadastrais.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {cadastroCompleto ? (
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  <strong>Cadastro verificado!</strong> Seus dados estão completos para prosseguir com a adesão.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="space-y-4">
                <Alert className="bg-amber-50 border-amber-200">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <AlertDescription className="text-amber-800">
                    <strong>Cadastro incompleto!</strong> Complete seus dados pessoais antes de solicitar a adesão.
                  </AlertDescription>
                </Alert>
                <Button 
                  className="w-full bg-amber-500 hover:bg-amber-600"
                  onClick={handleCompletarCadastro}
                >
                  Completar meu cadastro
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Próximos Passos */}
        {cadastroCompleto && (
          <Card className="mb-6 border-rose-200 bg-rose-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-rose-900">
                <Heart className="w-5 h-5 text-rose-600" />
                Próximo Passo
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-700 mb-4">
                Você está prestes a solicitar a adesão ao plano de telemedicina. 
                Na próxima etapa você poderá:
              </p>
              <ul className="space-y-2 mb-6">
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  Confirmar seus dados pessoais
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  Escolher incluir familiares (opcional)
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  Aceitar os termos de adesão
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  Enviar solicitação para aprovação do RH
                </li>
              </ul>
              
              <Alert className="bg-blue-50 border-blue-200 mb-4">
                <FileText className="w-4 h-4 text-blue-600" />
                <AlertDescription className="text-blue-800 text-sm">
                  <strong>Importante:</strong> O desconto será realizado diretamente em folha de pagamento 
                  após a aprovação do RH. Você será notificado por e-mail.
                </AlertDescription>
              </Alert>

              <Button 
                className="w-full bg-rose-500 hover:bg-rose-600 py-6 text-lg"
                onClick={() => toast.info('Fluxo completo de adesão será implementado no próximo bloco.')}
                data-testid="btn-continuar-adesao"
              >
                Continuar com a adesão
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Informações adicionais */}
        <div className="text-center text-sm text-slate-500">
          <p>Dúvidas? Entre em contato com o RH da sua empresa.</p>
        </div>
      </main>
    </div>
  );
}

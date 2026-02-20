import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import AdminSidebar from '@/components/AdminSidebar';
import { Settings, CreditCard, Shield, Trash2, Check, AlertTriangle, LogOut, Copy, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function DashboardConfiguracoes() {
  const { user, logout } = useAuth();
  const [asaasConfig, setAsaasConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [formData, setFormData] = useState({
    api_key: '',
    environment: 'sandbox'
  });

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const response = await axios.get(`${API}/asaas/config`);
      setAsaasConfig(response.data);
    } catch (error) {
      console.error('Error fetching config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    
    if (!formData.api_key.trim()) {
      toast.error('API Key é obrigatória');
      return;
    }
    
    setSaving(true);
    try {
      const response = await axios.post(`${API}/asaas/config`, formData);
      toast.success('Configuração salva com sucesso!');
      setFormData({ api_key: '', environment: 'sandbox' });
      fetchConfig();
    } catch (error) {
      console.error('Error saving config:', error);
      toast.error('Erro ao salvar configuração');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfig = async () => {
    try {
      await axios.delete(`${API}/asaas/config`);
      toast.success('Integração Asaas desativada');
      setShowConfirmDelete(false);
      fetchConfig();
    } catch (error) {
      console.error('Error deleting config:', error);
      toast.error('Erro ao desativar integração');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado para área de transferência!');
  };

  const getWebhookUrl = () => {
    if (!asaasConfig?.webhook_token) return '';
    const baseUrl = process.env.REACT_APP_BACKEND_URL || window.location.origin;
    return `${baseUrl}/api/webhooks/asaas/${asaasConfig.webhook_token}`;
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="dashboard-configuracoes">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">NR-1 SOCIAL</h1>
          <nav className="space-y-2">
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Dashboard
            </Link>
            <Link to="/relatorios" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Relatórios
            </Link>
            <Link to="/inadimplencia" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Inadimplência
            </Link>
            <Link to="/resgates" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Resgates
            </Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              Configurações
            </a>
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-6">
          <div className="mb-4">
            <p className="text-sm text-slate-400">Logado como:</p>
            <p className="font-semibold">{user?.name}</p>
          </div>
          <Button onClick={logout} variant="outline" className="w-full text-white border-slate-700 hover:bg-slate-800">
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-semibold text-slate-900" data-testid="page-title">
            Configurações do Sistema
          </h2>
          <p className="text-slate-600">Gerencie integrações e configurações financeiras</p>
        </div>

        {/* Asaas Integration Card */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden mb-8">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
            <div className="flex items-center gap-4">
              <div className="bg-white/20 p-3 rounded-lg">
                <CreditCard className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-2xl font-bold">Integração Asaas</h3>
                <p className="text-blue-100">Gateway de pagamentos PIX, Boleto e Cartão</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {asaasConfig?.configured ? (
              <div className="space-y-6">
                {/* Status Ativo */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-4">
                  <div className="bg-green-100 p-2 rounded-full">
                    <Check className="h-6 w-6 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-green-800">Integração Ativa</h4>
                    <p className="text-green-700 text-sm">
                      Ambiente: <span className="font-mono bg-green-100 px-2 py-0.5 rounded">{asaasConfig.environment}</span>
                    </p>
                  </div>
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={() => setShowConfirmDelete(true)}
                    data-testid="disable-asaas-btn"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Desativar
                  </Button>
                </div>

                {/* Webhook URL */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="h-5 w-5 text-slate-600" />
                    <h4 className="font-semibold text-slate-800">URL do Webhook</h4>
                  </div>
                  <p className="text-sm text-slate-600 mb-3">
                    Configure esta URL no painel do Asaas para receber notificações de pagamento automaticamente.
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-slate-100 px-3 py-2 rounded text-sm font-mono break-all">
                      {getWebhookUrl()}
                    </code>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => copyToClipboard(getWebhookUrl())}
                      data-testid="copy-webhook-btn"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Instruções */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-800 mb-2">Como configurar o Webhook no Asaas</h4>
                  <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                    <li>Acesse o painel do Asaas</li>
                    <li>Vá em Configurações → Integrações → Webhooks</li>
                    <li>Adicione um novo webhook com a URL acima</li>
                    <li>Selecione os eventos: PAYMENT_CONFIRMED, PAYMENT_RECEIVED, PAYMENT_OVERDUE</li>
                    <li>Salve e teste a integração</li>
                  </ol>
                  <a 
                    href="https://docs.asaas.com/docs/webhooks" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 hover:underline mt-3 text-sm"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Ver documentação do Asaas
                  </a>
                </div>

                {/* Reconfigure */}
                <div className="border-t border-slate-200 pt-6">
                  <h4 className="font-semibold text-slate-800 mb-4">Atualizar Configuração</h4>
                  <form onSubmit={handleSaveConfig} className="space-y-4">
                    <div>
                      <Label htmlFor="api_key">Nova API Key do Asaas</Label>
                      <Input
                        id="api_key"
                        type="password"
                        value={formData.api_key}
                        onChange={(e) => setFormData({...formData, api_key: e.target.value})}
                        placeholder="$aact_..."
                        data-testid="api-key-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="environment">Ambiente</Label>
                      <select
                        id="environment"
                        value={formData.environment}
                        onChange={(e) => setFormData({...formData, environment: e.target.value})}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        data-testid="environment-select"
                      >
                        <option value="sandbox">Sandbox (Testes)</option>
                        <option value="production">Produção</option>
                      </select>
                    </div>
                    <Button type="submit" disabled={saving} data-testid="save-config-btn">
                      {saving ? 'Salvando...' : 'Atualizar Configuração'}
                    </Button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Status Não Configurado */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center gap-4">
                  <div className="bg-yellow-100 p-2 rounded-full">
                    <AlertTriangle className="h-6 w-6 text-yellow-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-yellow-800">Integração Não Configurada</h4>
                    <p className="text-yellow-700 text-sm">
                      O sistema está funcionando em modo manual. Configure o Asaas para automatizar cobranças.
                    </p>
                  </div>
                </div>

                {/* Formulário de Configuração */}
                <form onSubmit={handleSaveConfig} className="space-y-4">
                  <div>
                    <Label htmlFor="api_key">API Key do Asaas *</Label>
                    <Input
                      id="api_key"
                      type="password"
                      value={formData.api_key}
                      onChange={(e) => setFormData({...formData, api_key: e.target.value})}
                      placeholder="$aact_..."
                      required
                      data-testid="api-key-input"
                    />
                    <p className="text-sm text-slate-500 mt-1">
                      Encontre sua API Key em: Asaas → Configurações → Integrações → API
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="environment">Ambiente *</Label>
                    <select
                      id="environment"
                      value={formData.environment}
                      onChange={(e) => setFormData({...formData, environment: e.target.value})}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      data-testid="environment-select"
                    >
                      <option value="sandbox">Sandbox (Testes)</option>
                      <option value="production">Produção</option>
                    </select>
                    <p className="text-sm text-slate-500 mt-1">
                      Use Sandbox para testes. Mude para Produção apenas quando estiver pronto.
                    </p>
                  </div>
                  <Button type="submit" disabled={saving} className="w-full" data-testid="save-config-btn">
                    {saving ? 'Salvando...' : 'Ativar Integração Asaas'}
                  </Button>
                </form>

                {/* Info */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <h4 className="font-semibold text-slate-800 mb-2">Benefícios da integração</h4>
                  <ul className="text-sm text-slate-600 space-y-1">
                    <li>• Geração automática de cobranças PIX e Boleto</li>
                    <li>• Confirmação automática de pagamentos</li>
                    <li>• Notificações por email para clientes</li>
                    <li>• QR Code PIX integrado na página de pagamento</li>
                    <li>• Relatórios de cobrança centralizados</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Outras Configurações */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6">
          <h3 className="text-xl font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Settings className="h-6 w-6 text-slate-600" />
            Outras Configurações
          </h3>
          <p className="text-slate-600">
            Mais configurações serão adicionadas em breve: notificações por email, regras de cobrança automática, etc.
          </p>
        </div>
      </div>

      {/* Modal Confirmar Desativação */}
      <Dialog open={showConfirmDelete} onOpenChange={setShowConfirmDelete}>
        <DialogContent data-testid="confirm-delete-modal">
          <DialogHeader>
            <DialogTitle>Desativar Integração Asaas?</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-slate-600">
              Ao desativar, o sistema voltará ao modo manual. Cobranças existentes não serão afetadas, mas novas cobranças não serão geradas automaticamente.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowConfirmDelete(false)}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={handleDeleteConfig} data-testid="confirm-delete-btn">
                Desativar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DashboardConfiguracoes;

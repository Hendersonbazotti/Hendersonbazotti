import React, { useState, useEffect } from 'react';
import { 
  Building2, User, CreditCard, Receipt, CheckCircle2, 
  AlertCircle, Loader2, Copy, QrCode, FileText,
  Wallet, ArrowRight, Info, Check, DollarSign
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

// Configuração visual dos cenários
const CENARIOS_CONFIG = {
  empresa_paga: {
    icon: Building2,
    color: 'green',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    textColor: 'text-green-700',
    badgeColor: 'bg-green-100 text-green-800'
  },
  desconto_folha: {
    icon: Receipt,
    color: 'blue',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    textColor: 'text-blue-700',
    badgeColor: 'bg-blue-100 text-blue-800'
  },
  pagamento_portal: {
    icon: Wallet,
    color: 'purple',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    textColor: 'text-purple-700',
    badgeColor: 'bg-purple-100 text-purple-800'
  }
};

export default function PortalCobranca({ colaboradorId, onAceiteRegistrado }) {
  const [loading, setLoading] = useState(true);
  const [cenarioData, setCenarioData] = useState(null);
  const [pagamentoData, setPagamentoData] = useState(null);
  const [showAceiteModal, setShowAceiteModal] = useState(false);
  const [aceiteTermos, setAceiteTermos] = useState(false);
  const [aceiteValor, setAceiteValor] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (colaboradorId) {
      carregarCenario();
    }
  }, [colaboradorId]);

  const carregarCenario = async () => {
    try {
      const response = await axios.get(`${API}/api/portal-colaborador/telemedicina/cobranca/cenario/${colaboradorId}`);
      setCenarioData(response.data);
      
      // Se for pagamento no portal, carregar dados de pagamento
      if (response.data.cenario_codigo === 'pagamento_portal') {
        const pagResponse = await axios.get(`${API}/api/portal-colaborador/telemedicina/cobranca/pagamentos/${colaboradorId}`);
        setPagamentoData(pagResponse.data);
      }
    } catch (error) {
      console.error('Erro ao carregar cenário:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRegistrarAceite = async () => {
    if (!aceiteTermos || !aceiteValor) {
      toast.error('É necessário marcar todas as confirmações');
      return;
    }

    setProcessando(true);
    try {
      await axios.post(`${API}/api/portal-colaborador/telemedicina/cobranca/registrar-aceite`, {
        colaborador_id: colaboradorId,
        cenario_cobranca: cenarioData.cenario_codigo,
        aceite_termos: aceiteTermos,
        aceite_valor: aceiteValor
      });

      toast.success('Aceite registrado com sucesso!');
      setShowAceiteModal(false);
      carregarCenario();
      if (onAceiteRegistrado) onAceiteRegistrado();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao registrar aceite');
    } finally {
      setProcessando(false);
    }
  };

  const copiarPix = (codigo) => {
    navigator.clipboard.writeText(codigo);
    setCopiado(true);
    toast.success('Código PIX copiado!');
    setTimeout(() => setCopiado(false), 3000);
  };

  if (loading) {
    return (
      <Card className="bg-slate-50">
        <CardContent className="py-8 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </CardContent>
      </Card>
    );
  }

  if (!cenarioData) return null;

  const config = CENARIOS_CONFIG[cenarioData.cenario_codigo] || CENARIOS_CONFIG.empresa_paga;
  const Icon = config.icon;

  // ============ CENÁRIO 1: EMPRESA PAGA ============
  if (cenarioData.cenario_codigo === 'empresa_paga') {
    return (
      <Card className={`${config.bgColor} ${config.borderColor} border-2`} data-testid="cobranca-empresa-paga">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className={`p-2 ${config.bgColor} rounded-lg`}>
              <Building2 className={`w-5 h-5 ${config.textColor}`} />
            </div>
            <span className={config.textColor}>Benefício Corporativo</span>
            <Badge className={config.badgeColor}>
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Sem custo para você
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert className="bg-white border-green-200">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
            <AlertDescription className="text-green-800">
              <strong>Ótima notícia!</strong> A empresa {cenarioData.empresa_nome || 'sua empresa'} custeia 
              integralmente o benefício de telemedicina para você.
            </AlertDescription>
          </Alert>

          <div className="p-4 bg-white rounded-xl border border-green-100">
            <p className="text-sm text-slate-600 mb-3">Informação corporativa:</p>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500">Valor do benefício:</span>
                <span className="font-semibold text-green-700">
                  R$ {cenarioData.valor_empresa?.toFixed(2) || '39,80'}/mês
                </span>
              </div>
              {cenarioData.composicao && (
                <div className="text-xs text-slate-500 pt-2 border-t">
                  <p>Composição: R$ {cenarioData.composicao.telemedicina?.toFixed(2)} (telemedicina) + R$ {cenarioData.composicao.plataforma?.toFixed(2)} (plataforma)</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 p-3 bg-green-100 rounded-lg">
            <DollarSign className="w-5 h-5 text-green-700" />
            <span className="text-sm font-medium text-green-800">
              Custo para você: R$ 0,00
            </span>
          </div>
        </CardContent>
      </Card>
    );
  }

  // ============ CENÁRIO 2: DESCONTO EM FOLHA ============
  if (cenarioData.cenario_codigo === 'desconto_folha') {
    return (
      <>
        <Card className={`${config.bgColor} ${config.borderColor} border-2`} data-testid="cobranca-desconto-folha">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className={`p-2 ${config.bgColor} rounded-lg`}>
                <Receipt className={`w-5 h-5 ${config.textColor}`} />
              </div>
              <span className={config.textColor}>Desconto em Folha</span>
              {cenarioData.aceite_registrado && (
                <Badge className={config.badgeColor}>
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Aceite confirmado
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert className="bg-white border-blue-200">
              <Info className="w-4 h-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                O valor da telemedicina será descontado mensalmente da sua folha de pagamento.
              </AlertDescription>
            </Alert>

            <div className="p-4 bg-white rounded-xl border border-blue-100">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-600">Valor mensal:</span>
                <span className="text-2xl font-bold text-blue-700">
                  R$ {cenarioData.valor_colaborador?.toFixed(2) || '29,90'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Descontado automaticamente no contracheque
              </p>
            </div>

            {!cenarioData.aceite_registrado ? (
              <Button 
                className="w-full bg-blue-600 hover:bg-blue-700"
                onClick={() => setShowAceiteModal(true)}
              >
                <FileText className="w-4 h-4 mr-2" />
                Confirmar aceite do desconto
              </Button>
            ) : (
              <div className="flex items-center gap-2 p-3 bg-blue-100 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-blue-700" />
                <div>
                  <span className="text-sm font-medium text-blue-800">Aceite registrado</span>
                  {cenarioData.data_aceite && (
                    <p className="text-xs text-blue-600">
                      em {new Date(cenarioData.data_aceite).toLocaleDateString('pt-BR')}
                    </p>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Modal de Aceite */}
        <Dialog open={showAceiteModal} onOpenChange={setShowAceiteModal}>
          <DialogContent className="max-w-md mx-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-blue-700">
                <Receipt className="w-5 h-5" />
                Confirmação de Desconto em Folha
              </DialogTitle>
              <DialogDescription>
                Confirme que está ciente dos termos do desconto mensal.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 text-center">
                <p className="text-sm text-blue-600 mb-1">Valor mensal</p>
                <p className="text-3xl font-bold text-blue-700">
                  R$ {cenarioData.valor_colaborador?.toFixed(2) || '29,90'}
                </p>
                <p className="text-xs text-blue-500 mt-1">Descontado em folha de pagamento</p>
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Checkbox 
                    id="aceite_termos"
                    checked={aceiteTermos}
                    onCheckedChange={setAceiteTermos}
                  />
                  <label htmlFor="aceite_termos" className="text-sm text-slate-700 cursor-pointer">
                    Li e concordo com os termos de adesão ao benefício de telemedicina e autorizo 
                    o desconto mensal em minha folha de pagamento.
                  </label>
                </div>

                <div className="flex items-start gap-3">
                  <Checkbox 
                    id="aceite_valor"
                    checked={aceiteValor}
                    onCheckedChange={setAceiteValor}
                  />
                  <label htmlFor="aceite_valor" className="text-sm text-slate-700 cursor-pointer">
                    Estou ciente do valor de <strong>R$ {cenarioData.valor_colaborador?.toFixed(2) || '29,90'}</strong> mensais 
                    que será descontado do meu salário.
                  </label>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowAceiteModal(false)} disabled={processando}>
                Cancelar
              </Button>
              <Button 
                className="bg-blue-600 hover:bg-blue-700"
                onClick={handleRegistrarAceite}
                disabled={processando || !aceiteTermos || !aceiteValor}
              >
                {processando ? (
                  <><Loader2 className="w-4 h-4 animate-spin mr-2" />Processando...</>
                ) : (
                  <><Check className="w-4 h-4 mr-2" />Confirmar Aceite</>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  // ============ CENÁRIO 3: PAGAMENTO NO PORTAL ============
  if (cenarioData.cenario_codigo === 'pagamento_portal') {
    return (
      <>
        <Card className={`${config.bgColor} ${config.borderColor} border-2`} data-testid="cobranca-pagamento-portal">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className={`p-2 ${config.bgColor} rounded-lg`}>
                <Wallet className={`w-5 h-5 ${config.textColor}`} />
              </div>
              <span className={config.textColor}>Pagamento no Portal</span>
              {cenarioData.aceite_registrado && (
                <Badge className={config.badgeColor}>
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Ativo
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert className="bg-white border-purple-200">
              <Info className="w-4 h-4 text-purple-600" />
              <AlertDescription className="text-purple-800">
                A mensalidade é paga diretamente por você através do portal, utilizando PIX ou boleto.
              </AlertDescription>
            </Alert>

            <div className="p-4 bg-white rounded-xl border border-purple-100">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-600">Mensalidade:</span>
                <span className="text-2xl font-bold text-purple-700">
                  R$ {cenarioData.valor_colaborador?.toFixed(2) || '29,90'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Vencimento: Todo dia 10
              </p>
            </div>

            {!cenarioData.aceite_registrado ? (
              <Button 
                className="w-full bg-purple-600 hover:bg-purple-700"
                onClick={() => setShowAceiteModal(true)}
              >
                <FileText className="w-4 h-4 mr-2" />
                Confirmar aceite e ver formas de pagamento
              </Button>
            ) : (
              <div className="space-y-3">
                {/* Opções de Pagamento */}
                <div className="grid grid-cols-1 gap-3">
                  {/* PIX */}
                  <div className="p-4 bg-white rounded-xl border border-purple-100">
                    <div className="flex items-center gap-2 mb-3">
                      <QrCode className="w-5 h-5 text-purple-600" />
                      <span className="font-medium text-purple-800">Pagar com PIX</span>
                      <Badge className="bg-green-100 text-green-700 text-xs">Instantâneo</Badge>
                    </div>
                    
                    {pagamentoData?.pagamento?.pix && (
                      <div className="space-y-2">
                        <div className="p-3 bg-purple-50 rounded-lg">
                          <p className="text-xs text-purple-600 mb-1">Chave PIX:</p>
                          <p className="text-sm font-mono text-purple-800">{pagamentoData.pagamento.pix.chave}</p>
                        </div>
                        
                        <Button 
                          variant="outline"
                          className="w-full border-purple-200 text-purple-700 hover:bg-purple-50"
                          onClick={() => copiarPix(pagamentoData.pagamento.pix.codigo_copia_cola)}
                        >
                          {copiado ? (
                            <><CheckCircle2 className="w-4 h-4 mr-2" />Copiado!</>
                          ) : (
                            <><Copy className="w-4 h-4 mr-2" />Copiar código PIX</>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Boleto */}
                  <div className="p-4 bg-white rounded-xl border border-purple-100">
                    <div className="flex items-center gap-2 mb-3">
                      <FileText className="w-5 h-5 text-purple-600" />
                      <span className="font-medium text-purple-800">Boleto Bancário</span>
                    </div>
                    <Button 
                      variant="outline"
                      className="w-full border-purple-200 text-purple-700 hover:bg-purple-50"
                    >
                      <ArrowRight className="w-4 h-4 mr-2" />
                      Gerar boleto
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Modal de Aceite */}
        <Dialog open={showAceiteModal} onOpenChange={setShowAceiteModal}>
          <DialogContent className="max-w-md mx-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-purple-700">
                <Wallet className="w-5 h-5" />
                Confirmação de Pagamento no Portal
              </DialogTitle>
              <DialogDescription>
                Confirme que está ciente dos termos de pagamento mensal.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="p-4 bg-purple-50 rounded-xl border border-purple-100 text-center">
                <p className="text-sm text-purple-600 mb-1">Valor mensal</p>
                <p className="text-3xl font-bold text-purple-700">
                  R$ {cenarioData.valor_colaborador?.toFixed(2) || '29,90'}
                </p>
                <p className="text-xs text-purple-500 mt-1">Pagamento via PIX ou Boleto</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-700">
                  <strong>Formas de pagamento disponíveis:</strong>
                </p>
                <ul className="text-sm text-slate-600 mt-2 space-y-1">
                  <li className="flex items-center gap-2">
                    <QrCode className="w-4 h-4" /> PIX (pagamento instantâneo)
                  </li>
                  <li className="flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Boleto bancário
                  </li>
                </ul>
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Checkbox 
                    id="aceite_termos_portal"
                    checked={aceiteTermos}
                    onCheckedChange={setAceiteTermos}
                  />
                  <label htmlFor="aceite_termos_portal" className="text-sm text-slate-700 cursor-pointer">
                    Li e concordo com os termos de adesão ao benefício de telemedicina e 
                    me comprometo a realizar o pagamento mensal através do portal.
                  </label>
                </div>

                <div className="flex items-start gap-3">
                  <Checkbox 
                    id="aceite_valor_portal"
                    checked={aceiteValor}
                    onCheckedChange={setAceiteValor}
                  />
                  <label htmlFor="aceite_valor_portal" className="text-sm text-slate-700 cursor-pointer">
                    Estou ciente do valor de <strong>R$ {cenarioData.valor_colaborador?.toFixed(2) || '29,90'}</strong> mensais 
                    com vencimento todo dia 10.
                  </label>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowAceiteModal(false)} disabled={processando}>
                Cancelar
              </Button>
              <Button 
                className="bg-purple-600 hover:bg-purple-700"
                onClick={handleRegistrarAceite}
                disabled={processando || !aceiteTermos || !aceiteValor}
              >
                {processando ? (
                  <><Loader2 className="w-4 h-4 animate-spin mr-2" />Processando...</>
                ) : (
                  <><Check className="w-4 h-4 mr-2" />Confirmar e Ver Pagamento</>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return null;
}

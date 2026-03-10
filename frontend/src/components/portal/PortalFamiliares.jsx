import React, { useState, useEffect } from 'react';
import { 
  Users, UserPlus, Edit2, Trash2, CheckCircle2, 
  AlertCircle, Loader2, ChevronDown, ChevronUp,
  Heart, Calendar, Phone, Mail, User, FileText,
  DollarSign, Check, Info, Receipt, Wallet
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger
} from '@/components/ui/collapsible';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

export default function PortalFamiliares({ colaboradorId, cenarioCobranca, onFamiliarAdicionado }) {
  const [loading, setLoading] = useState(true);
  const [familiares, setFamiliares] = useState([]);
  const [cobrancaInfo, setCobrancaInfo] = useState(null);
  const [parentescosPermitidos, setParentescosPermitidos] = useState([]);
  const [expanded, setExpanded] = useState(true);
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAceiteModal, setShowAceiteModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [familiarToDelete, setFamiliarToDelete] = useState(null);
  const [processando, setProcessando] = useState(false);
  
  // Form states
  const [formData, setFormData] = useState({
    nome_completo: '',
    cpf: '',
    data_nascimento: '',
    parentesco: '',
    telefone: '',
    email: ''
  });
  const [aceiteTermos, setAceiteTermos] = useState(false);
  const [aceiteValor, setAceiteValor] = useState(false);

  useEffect(() => {
    if (colaboradorId) {
      carregarFamiliares();
    }
  }, [colaboradorId]);

  const carregarFamiliares = async () => {
    try {
      const response = await axios.get(`${API}/api/portal-colaborador/telemedicina/familiares/${colaboradorId}`);
      setFamiliares(response.data.familiares || []);
      setCobrancaInfo(response.data.cobranca);
      setParentescosPermitidos(response.data.parentescos_permitidos || []);
    } catch (error) {
      console.error('Erro ao carregar familiares:', error);
      if (error.code === 'ERR_NETWORK' || error.message?.includes('Network')) {
        toast.error('Sem conexão com o servidor. Tente novamente em alguns segundos.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddFamiliar = async () => {
    if (!formData.nome_completo || !formData.data_nascimento || !formData.parentesco) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    setProcessando(true);
    try {
      await axios.post(`${API}/api/portal-colaborador/telemedicina/familiares/adicionar`, {
        colaborador_id: colaboradorId,
        ...formData
      });

      toast.success('Familiar adicionado com sucesso!');
      setShowAddModal(false);
      resetForm();
      carregarFamiliares();
      if (onFamiliarAdicionado) onFamiliarAdicionado();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao adicionar familiar');
    } finally {
      setProcessando(false);
    }
  };

  const handleDeleteFamiliar = async () => {
    if (!familiarToDelete) return;

    setProcessando(true);
    try {
      await axios.delete(`${API}/api/portal-colaborador/telemedicina/familiares/${familiarToDelete.id}`);
      toast.success('Familiar removido do plano');
      setShowDeleteModal(false);
      setFamiliarToDelete(null);
      carregarFamiliares();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao remover familiar');
    } finally {
      setProcessando(false);
    }
  };

  const handleRegistrarAceite = async () => {
    if (!aceiteTermos || !aceiteValor) {
      toast.error('É necessário marcar todas as confirmações');
      return;
    }

    setProcessando(true);
    try {
      await axios.post(`${API}/api/portal-colaborador/telemedicina/familiares/registrar-aceite`, {
        colaborador_id: colaboradorId,
        aceite_termos: aceiteTermos,
        aceite_valor: aceiteValor
      });

      toast.success('Aceite dos familiares registrado!');
      setShowAceiteModal(false);
      setAceiteTermos(false);
      setAceiteValor(false);
      carregarFamiliares();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao registrar aceite');
    } finally {
      setProcessando(false);
    }
  };

  const resetForm = () => {
    setFormData({
      nome_completo: '',
      cpf: '',
      data_nascimento: '',
      parentesco: '',
      telefone: '',
      email: ''
    });
  };

  const formatCPF = (value) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 11) {
      return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    }
    return value;
  };

  const formatPhone = (value) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 11) {
      return digits.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    }
    return value;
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

  const temFamiliares = familiares.length > 0;
  const precisaAceite = temFamiliares && !cobrancaInfo?.aceite_registrado && cenarioCobranca !== 'empresa_paga';

  return (
    <>
      <Collapsible open={expanded} onOpenChange={setExpanded}>
        <Card className="border-2 border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50" data-testid="familiares-section">
          <CollapsibleTrigger className="w-full">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between text-lg">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <Users className="w-5 h-5 text-orange-600" />
                  </div>
                  <span className="text-orange-800">Familiares / Dependentes</span>
                  {temFamiliares && (
                    <Badge className="bg-orange-100 text-orange-700">
                      {familiares.length} {familiares.length === 1 ? 'familiar' : 'familiares'}
                    </Badge>
                  )}
                </div>
                {expanded ? (
                  <ChevronUp className="w-5 h-5 text-orange-600" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-orange-600" />
                )}
              </CardTitle>
            </CardHeader>
          </CollapsibleTrigger>

          <CollapsibleContent>
            <CardContent className="space-y-4">
              {/* Info sobre cobrança de familiares */}
              <Alert className="bg-white border-orange-200">
                <Info className="w-4 h-4 text-orange-600" />
                <AlertDescription className="text-orange-800">
                  Você pode incluir familiares no plano de telemedicina. 
                  <strong> Valor: R$ {cobrancaInfo?.valor_por_familiar?.toFixed(2) || '19,90'}/mês por familiar</strong>.
                  {cobrancaInfo?.forma_pagamento === 'desconto_folha' 
                    ? ' O valor será descontado em folha junto com o seu.'
                    : ' O valor será cobrado junto com a sua mensalidade no portal.'}
                </AlertDescription>
              </Alert>

              {/* Lista de familiares */}
              {temFamiliares ? (
                <div className="space-y-3">
                  {familiares.map((familiar) => (
                    <div 
                      key={familiar.id}
                      className="p-4 bg-white rounded-xl border border-orange-100 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                          <Heart className="w-5 h-5 text-orange-600" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{familiar.nome_completo}</p>
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <Badge variant="outline" className="text-xs">{familiar.parentesco}</Badge>
                            {familiar.data_nascimento && (
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {familiar.data_nascimento.match(/^\d{4}-\d{2}-\d{2}$/) 
                                  ? familiar.data_nascimento.split('-').reverse().join('/')
                                  : new Date(familiar.data_nascimento).toLocaleDateString('pt-BR')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-green-100 text-green-700">Ativo</Badge>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          onClick={() => {
                            setFamiliarToDelete(familiar);
                            setShowDeleteModal(true);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  {/* Resumo de cobrança */}
                  <div className="p-4 bg-orange-100 rounded-xl">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-orange-800">
                        Total familiares ({familiares.length}):
                      </span>
                      <span className="text-lg font-bold text-orange-700">
                        R$ {cobrancaInfo?.valor_total?.toFixed(2) || '0,00'}/mês
                      </span>
                    </div>
                  </div>

                  {/* Aceite necessário */}
                  {precisaAceite && (
                    <Alert className="bg-amber-50 border-amber-300">
                      <AlertCircle className="w-4 h-4 text-amber-600" />
                      <AlertDescription className="text-amber-800">
                        É necessário confirmar o aceite para a cobrança dos familiares.
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* Botão de aceite ou status */}
                  {precisaAceite ? (
                    <Button 
                      className="w-full bg-orange-600 hover:bg-orange-700"
                      onClick={() => setShowAceiteModal(true)}
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Confirmar aceite dos familiares
                    </Button>
                  ) : cobrancaInfo?.aceite_registrado && (
                    <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200">
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                      <div>
                        <span className="text-sm font-medium text-green-800">Aceite registrado</span>
                        {cobrancaInfo.data_aceite && (
                          <p className="text-xs text-green-600">
                            em {new Date(cobrancaInfo.data_aceite).toLocaleDateString('pt-BR')}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Users className="w-12 h-12 text-orange-300 mx-auto mb-3" />
                  <p className="text-slate-600 mb-2">Nenhum familiar cadastrado</p>
                  <p className="text-sm text-slate-500">
                    Adicione seus dependentes para que eles também tenham acesso à telemedicina.
                  </p>
                </div>
              )}

              {/* Botão adicionar familiar */}
              <Button 
                variant="outline"
                className="w-full border-orange-300 text-orange-700 hover:bg-orange-50"
                onClick={() => setShowAddModal(true)}
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Adicionar familiar
              </Button>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Modal Adicionar Familiar */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="max-w-md mx-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-orange-700">
              <UserPlus className="w-5 h-5" />
              Adicionar Familiar
            </DialogTitle>
            <DialogDescription>
              Preencha os dados do familiar para incluí-lo no plano de telemedicina.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="nome_completo">Nome Completo *</Label>
              <Input
                id="nome_completo"
                value={formData.nome_completo}
                onChange={(e) => setFormData({...formData, nome_completo: e.target.value})}
                placeholder="Nome do familiar"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="parentesco">Parentesco *</Label>
              <Select 
                value={formData.parentesco}
                onValueChange={(value) => setFormData({...formData, parentesco: value})}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecione o parentesco" />
                </SelectTrigger>
                <SelectContent>
                  {parentescosPermitidos.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="data_nascimento">Data de Nascimento *</Label>
              <Input
                id="data_nascimento"
                type="date"
                value={formData.data_nascimento}
                onChange={(e) => setFormData({...formData, data_nascimento: e.target.value})}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="cpf">CPF (opcional)</Label>
              <Input
                id="cpf"
                value={formData.cpf}
                onChange={(e) => setFormData({...formData, cpf: formatCPF(e.target.value)})}
                placeholder="000.000.000-00"
                className="mt-1"
                maxLength={14}
              />
            </div>

            <div>
              <Label htmlFor="telefone">Telefone (opcional)</Label>
              <Input
                id="telefone"
                value={formData.telefone}
                onChange={(e) => setFormData({...formData, telefone: formatPhone(e.target.value)})}
                placeholder="(00) 00000-0000"
                className="mt-1"
                maxLength={15}
              />
            </div>

            <div>
              <Label htmlFor="email">E-mail (opcional)</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                placeholder="email@exemplo.com"
                className="mt-1"
              />
            </div>

            <Alert className="bg-orange-50 border-orange-200">
              <DollarSign className="w-4 h-4 text-orange-600" />
              <AlertDescription className="text-orange-800">
                Valor adicional: <strong>R$ {cobrancaInfo?.valor_por_familiar?.toFixed(2) || '19,90'}/mês</strong>
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => {setShowAddModal(false); resetForm();}} disabled={processando}>
              Cancelar
            </Button>
            <Button 
              className="bg-orange-600 hover:bg-orange-700"
              onClick={handleAddFamiliar}
              disabled={processando}
            >
              {processando ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" />Adicionando...</>
              ) : (
                <><UserPlus className="w-4 h-4 mr-2" />Adicionar</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Aceite Familiares */}
      <Dialog open={showAceiteModal} onOpenChange={setShowAceiteModal}>
        <DialogContent className="max-w-md mx-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-orange-700">
              {cobrancaInfo?.forma_pagamento === 'desconto_folha' ? (
                <Receipt className="w-5 h-5" />
              ) : (
                <Wallet className="w-5 h-5" />
              )}
              Confirmar Aceite dos Familiares
            </DialogTitle>
            <DialogDescription>
              Confirme a cobrança mensal pelos familiares cadastrados.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="p-4 bg-orange-50 rounded-xl text-center">
              <p className="text-sm text-orange-600 mb-1">
                {familiares.length} {familiares.length === 1 ? 'familiar' : 'familiares'} × R$ {cobrancaInfo?.valor_por_familiar?.toFixed(2)}
              </p>
              <p className="text-3xl font-bold text-orange-700">
                R$ {cobrancaInfo?.valor_total?.toFixed(2) || '0,00'}/mês
              </p>
              <p className="text-xs text-orange-500 mt-1">
                {cobrancaInfo?.forma_pagamento === 'desconto_folha' 
                  ? 'Descontado em folha de pagamento'
                  : 'Cobrado junto com sua mensalidade no portal'}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Familiares incluídos:</p>
              {familiares.map((f) => (
                <div key={f.id} className="flex items-center gap-2 text-sm text-slate-600">
                  <Heart className="w-4 h-4 text-orange-500" />
                  <span>{f.nome_completo}</span>
                  <Badge variant="outline" className="text-xs">{f.parentesco}</Badge>
                </div>
              ))}
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Checkbox 
                  id="aceite_termos_fam"
                  checked={aceiteTermos}
                  onCheckedChange={setAceiteTermos}
                />
                <label htmlFor="aceite_termos_fam" className="text-sm text-slate-700 cursor-pointer">
                  Li e concordo com os termos de inclusão dos familiares no plano de telemedicina 
                  e autorizo a cobrança mensal correspondente.
                </label>
              </div>

              <div className="flex items-start gap-3">
                <Checkbox 
                  id="aceite_valor_fam"
                  checked={aceiteValor}
                  onCheckedChange={setAceiteValor}
                />
                <label htmlFor="aceite_valor_fam" className="text-sm text-slate-700 cursor-pointer">
                  Estou ciente do valor adicional de <strong>R$ {cobrancaInfo?.valor_total?.toFixed(2)}</strong> mensais 
                  referente aos {familiares.length} familiares cadastrados.
                </label>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowAceiteModal(false)} disabled={processando}>
              Cancelar
            </Button>
            <Button 
              className="bg-orange-600 hover:bg-orange-700"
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

      {/* Modal Confirmar Remoção */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent className="max-w-sm mx-4">
          <DialogHeader>
            <DialogTitle className="text-red-600">Remover Familiar</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja remover <strong>{familiarToDelete?.nome_completo}</strong> do plano de telemedicina?
            </DialogDescription>
          </DialogHeader>

          <Alert className="bg-red-50 border-red-200">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <AlertDescription className="text-red-700">
              O familiar perderá o acesso às consultas e o valor será ajustado na próxima cobrança.
            </AlertDescription>
          </Alert>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowDeleteModal(false)} disabled={processando}>
              Cancelar
            </Button>
            <Button 
              variant="destructive"
              onClick={handleDeleteFamiliar}
              disabled={processando}
            >
              {processando ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" />Removendo...</>
              ) : (
                <><Trash2 className="w-4 h-4 mr-2" />Remover</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

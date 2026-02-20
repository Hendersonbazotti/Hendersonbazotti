import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import AdminSidebar from '@/components/AdminSidebar';
import { 
  AlertTriangle, XCircle, Clock, CheckCircle, Download, LogOut,
  Mail, Lock, Unlock, DollarSign, ChevronLeft, RefreshCw,
  Calendar, Building2, User, Send
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function DashboardInadimplencia() {
  const { user, logout, token } = useAuth();
  const [dueSoon, setDueSoon] = useState([]);        // A vencer (D-10)
  const [overdue, setOverdue] = useState([]);        // Vencidas
  const [blocked, setBlocked] = useState([]);        // Bloqueadas
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [activeTab, setActiveTab] = useState('due-soon');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/inadimplencia/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDueSoon(response.data.due_soon || []);
      setOverdue(response.data.overdue || []);
      setBlocked(response.data.blocked || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados de inadimplência');
    } finally {
      setLoading(false);
    }
  };

  // Enviar email de aviso D-10
  const handleSendDueReminder = async (company) => {
    setActionLoading(true);
    try {
      await axios.post(`${API}/inadimplencia/send-reminder/${company.id}`, 
        { type: 'DUE_D10' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Email de lembrete enviado para ${company.name}`);
    } catch (error) {
      toast.error('Erro ao enviar email: ' + (error.response?.data?.detail || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  // Enviar email de cobrança vencida
  const handleSendOverdueNotice = async (company) => {
    setActionLoading(true);
    try {
      await axios.post(`${API}/inadimplencia/send-reminder/${company.id}`, 
        { type: 'OVERDUE' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Email de cobrança enviado para ${company.name}`);
    } catch (error) {
      toast.error('Erro ao enviar email: ' + (error.response?.data?.detail || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  // Bloquear empresa (MANUAL)
  const handleBlock = async () => {
    if (!selectedCompany) return;
    setActionLoading(true);
    try {
      await axios.post(`${API}/inadimplencia/block/${selectedCompany.id}`, 
        { reason: blockReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`${selectedCompany.name} bloqueada com sucesso`);
      setShowBlockModal(false);
      setBlockReason('');
      fetchData();
    } catch (error) {
      toast.error('Erro ao bloquear: ' + (error.response?.data?.detail || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  // Desbloquear empresa
  const handleUnblock = async (company) => {
    setActionLoading(true);
    try {
      await axios.post(`${API}/inadimplencia/unblock/${company.id}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`${company.name} desbloqueada com sucesso`);
      fetchData();
    } catch (error) {
      toast.error('Erro ao desbloquear: ' + (error.response?.data?.detail || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  // Dar baixa manual no pagamento
  const handleMarkAsPaid = async () => {
    if (!selectedCompany) return;
    setActionLoading(true);
    try {
      const response = await axios.post(`${API}/inadimplencia/mark-paid/${selectedCompany.id}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.commission_generated) {
        toast.success(`Pagamento registrado! Comissão de R$ ${response.data.commission_amount?.toFixed(2)} gerada para o parceiro.`);
      } else {
        toast.success(`Pagamento de ${selectedCompany.name} registrado com sucesso`);
      }
      
      setShowPaymentModal(false);
      fetchData();
    } catch (error) {
      toast.error('Erro ao registrar pagamento: ' + (error.response?.data?.detail || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  // Exportar CSV
  const handleExportCSV = () => {
    const allCompanies = [...dueSoon, ...overdue, ...blocked];
    const headers = ['Empresa', 'CNPJ', 'Status', 'Dias', 'Vencimento', 'Valor', 'Parceiro'];
    const rows = allCompanies.map(c => [
      c.name,
      c.cnpj || '-',
      c.status,
      c.days_until_due || c.days_overdue || 0,
      c.due_date ? new Date(c.due_date).toLocaleDateString('pt-BR') : '-',
      `R$ ${(c.amount || 0).toFixed(2)}`,
      c.partner_name || 'Orgânico'
    ]);

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `inadimplencia_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const renderCompanyCard = (company, type) => {
    const isOverdue = type === 'overdue';
    const isBlocked = type === 'blocked';
    const isDueSoon = type === 'due-soon';

    return (
      <div
        key={company.id}
        className={`p-5 rounded-lg border-2 ${
          isBlocked ? 'bg-red-50 border-red-300' :
          isOverdue ? 'bg-orange-50 border-orange-300' :
          'bg-amber-50 border-amber-300'
        }`}
        data-testid={`company-${company.id}`}
      >
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <Building2 className={`h-5 w-5 ${isBlocked ? 'text-red-600' : isOverdue ? 'text-orange-600' : 'text-amber-600'}`} />
              <h4 className="font-semibold text-slate-900 text-lg">{company.name}</h4>
              <Badge className={
                isBlocked ? 'bg-red-600' :
                isOverdue ? 'bg-orange-600' :
                'bg-amber-600'
              }>
                {isBlocked ? 'BLOQUEADA' : isOverdue ? 'VENCIDA' : 'A VENCER'}
              </Badge>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mt-3 text-sm">
              <div>
                <span className="text-slate-500">CNPJ:</span>
                <span className="ml-2 text-slate-700">{company.cnpj || 'Não informado'}</span>
              </div>
              <div>
                <span className="text-slate-500">Cidade/UF:</span>
                <span className="ml-2 text-slate-700">{company.city}/{company.state}</span>
              </div>
              <div>
                <span className="text-slate-500">Vencimento:</span>
                <span className={`ml-2 font-semibold ${isOverdue || isBlocked ? 'text-red-600' : 'text-amber-600'}`}>
                  {company.due_date ? new Date(company.due_date).toLocaleDateString('pt-BR') : '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">{isDueSoon ? 'Dias até vencer:' : 'Dias em atraso:'}</span>
                <span className={`ml-2 font-bold ${isDueSoon ? 'text-amber-600' : 'text-red-600'}`}>
                  {isDueSoon ? company.days_until_due : company.days_overdue}
                </span>
              </div>
              {company.partner_name && (
                <div className="col-span-2">
                  <span className="text-slate-500">Indicado por:</span>
                  <span className="ml-2 text-teal-600 font-medium">{company.partner_name}</span>
                </div>
              )}
            </div>
          </div>

          <div className="text-right ml-4">
            <p className="text-sm text-slate-500">Valor</p>
            <p className="text-2xl font-bold text-slate-900">
              R$ {(company.amount || 0).toFixed(2)}
            </p>
            
            <div className="flex flex-col gap-2 mt-4">
              {/* Botão de Email */}
              {!isBlocked && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => isDueSoon ? handleSendDueReminder(company) : handleSendOverdueNotice(company)}
                  disabled={actionLoading}
                  className="text-blue-600 border-blue-300 hover:bg-blue-50"
                >
                  <Mail className="h-4 w-4 mr-1" />
                  Enviar {isDueSoon ? 'Lembrete' : 'Cobrança'}
                </Button>
              )}

              {/* Botão de Baixa */}
              {(isOverdue || isBlocked) && (
                <Button
                  size="sm"
                  onClick={() => { setSelectedCompany(company); setShowPaymentModal(true); }}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <DollarSign className="h-4 w-4 mr-1" />
                  Dar Baixa
                </Button>
              )}

              {/* Botão Bloquear/Desbloquear */}
              {isBlocked ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleUnblock(company)}
                  disabled={actionLoading}
                  className="text-green-600 border-green-300"
                >
                  <Unlock className="h-4 w-4 mr-1" />
                  Desbloquear
                </Button>
              ) : isOverdue && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setSelectedCompany(company); setShowBlockModal(true); }}
                  className="text-red-600 border-red-300"
                >
                  <Lock className="h-4 w-4 mr-1" />
                  Bloquear
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500 mx-auto"></div>
          <p className="text-slate-400 mt-4">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="inadimplencia-dashboard">
      {/* Header */}
      <div className="bg-slate-900 text-white p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/admin" className="text-slate-400 hover:text-white">
              <ChevronLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Gestão de Inadimplência
              </h1>
              <p className="text-sm text-slate-400">Vencimentos, cobranças e bloqueios</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={fetchData} className="border-slate-600 text-white">
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportCSV} className="border-slate-600 text-white">
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </Button>
            <div className="text-sm text-slate-400">
              {user?.name}
            </div>
            <Button variant="ghost" size="sm" onClick={logout} className="text-white">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-amber-500" />
              <div>
                <p className="text-sm text-slate-600">A Vencer (D-10)</p>
                <p className="text-2xl font-bold text-amber-600">{dueSoon.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-8 w-8 text-orange-500" />
              <div>
                <p className="text-sm text-slate-600">Vencidas</p>
                <p className="text-2xl font-bold text-orange-600">{overdue.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <XCircle className="h-8 w-8 text-red-500" />
              <div>
                <p className="text-sm text-slate-600">Bloqueadas</p>
                <p className="text-2xl font-bold text-red-600">{blocked.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <DollarSign className="h-8 w-8 text-slate-500" />
              <div>
                <p className="text-sm text-slate-600">Total em Aberto</p>
                <p className="text-2xl font-bold text-slate-700">
                  R$ {([...dueSoon, ...overdue, ...blocked].reduce((sum, c) => sum + (c.amount || 0), 0)).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="border-b border-slate-200 px-6 pt-4">
              <TabsList className="bg-transparent p-0">
                <TabsTrigger 
                  value="due-soon"
                  className="data-[state=active]:bg-amber-50 data-[state=active]:text-amber-700 data-[state=active]:border-b-2 data-[state=active]:border-amber-500 rounded-none px-6"
                >
                  <Clock className="h-4 w-4 mr-2" />
                  A Vencer ({dueSoon.length})
                </TabsTrigger>
                <TabsTrigger 
                  value="overdue"
                  className="data-[state=active]:bg-orange-50 data-[state=active]:text-orange-700 data-[state=active]:border-b-2 data-[state=active]:border-orange-500 rounded-none px-6"
                >
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  Vencidas ({overdue.length})
                </TabsTrigger>
                <TabsTrigger 
                  value="blocked"
                  className="data-[state=active]:bg-red-50 data-[state=active]:text-red-700 data-[state=active]:border-b-2 data-[state=active]:border-red-500 rounded-none px-6"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Bloqueadas ({blocked.length})
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="due-soon" className="p-6 m-0">
              <div className="mb-4 p-4 bg-amber-50 rounded-lg border border-amber-200">
                <p className="text-amber-800 text-sm">
                  <strong>A Vencer (D-10):</strong> Empresas com vencimento nos próximos 10 dias. 
                  Envie lembretes para evitar inadimplência.
                </p>
              </div>
              {dueSoon.length > 0 ? (
                <div className="space-y-4">
                  {dueSoon.map(company => renderCompanyCard(company, 'due-soon'))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
                  <p>Nenhuma empresa com vencimento próximo!</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="overdue" className="p-6 m-0">
              <div className="mb-4 p-4 bg-orange-50 rounded-lg border border-orange-200">
                <p className="text-orange-800 text-sm">
                  <strong>Vencidas:</strong> Empresas com pagamento em atraso. 
                  Envie cobranças e considere bloqueio após tentativas.
                </p>
              </div>
              {overdue.length > 0 ? (
                <div className="space-y-4">
                  {overdue.map(company => renderCompanyCard(company, 'overdue'))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
                  <p>Nenhuma cobrança vencida!</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="blocked" className="p-6 m-0">
              <div className="mb-4 p-4 bg-red-50 rounded-lg border border-red-200">
                <p className="text-red-800 text-sm">
                  <strong>Bloqueadas:</strong> Empresas com acesso suspenso por inadimplência. 
                  Desbloqueie após confirmação de pagamento.
                </p>
              </div>
              {blocked.length > 0 ? (
                <div className="space-y-4">
                  {blocked.map(company => renderCompanyCard(company, 'blocked'))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
                  <p>Nenhuma empresa bloqueada!</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Modal de Baixa de Pagamento */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-600">
              <DollarSign className="h-5 w-5" />
              Registrar Pagamento
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-slate-600">
              Confirma a baixa de pagamento para <strong>{selectedCompany?.name}</strong>?
            </p>
            <div className="bg-slate-50 p-4 rounded-lg">
              <p className="text-sm text-slate-500">Valor:</p>
              <p className="text-2xl font-bold text-green-600">
                R$ {(selectedCompany?.amount || 0).toFixed(2)}
              </p>
            </div>
            {selectedCompany?.partner_name && (
              <div className="bg-teal-50 p-4 rounded-lg border border-teal-200">
                <p className="text-sm text-teal-700">
                  <strong>Indicado por:</strong> {selectedCompany.partner_name}
                </p>
                <p className="text-sm text-teal-600 mt-1">
                  Ao confirmar, a comissão será creditada automaticamente para o parceiro.
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPaymentModal(false)}>
              Cancelar
            </Button>
            <Button 
              className="bg-green-600 hover:bg-green-700"
              onClick={handleMarkAsPaid}
              disabled={actionLoading}
            >
              {actionLoading ? 'Processando...' : 'Confirmar Pagamento'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Bloqueio */}
      <Dialog open={showBlockModal} onOpenChange={setShowBlockModal}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <Lock className="h-5 w-5" />
              Bloquear Empresa
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-slate-600">
              Deseja bloquear o acesso de <strong>{selectedCompany?.name}</strong>?
            </p>
            <div className="bg-red-50 p-4 rounded-lg border border-red-200">
              <p className="text-sm text-red-700">
                <strong>Atenção:</strong> A empresa perderá acesso à plataforma até que o pagamento seja regularizado.
              </p>
            </div>
            <div>
              <label className="text-sm text-slate-600 block mb-2">Motivo do bloqueio (opcional):</label>
              <Textarea
                placeholder="Ex: Inadimplência há mais de 30 dias..."
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="min-h-[80px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBlockModal(false)}>
              Cancelar
            </Button>
            <Button 
              className="bg-red-600 hover:bg-red-700"
              onClick={handleBlock}
              disabled={actionLoading}
            >
              {actionLoading ? 'Bloqueando...' : 'Confirmar Bloqueio'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DashboardInadimplencia;

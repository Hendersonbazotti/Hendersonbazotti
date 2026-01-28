import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { 
  Wallet, DollarSign, CheckCircle2, Clock, ArrowUpRight,
  TrendingUp, Calendar, Building2, ChevronRight, Banknote, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const API = process.env.REACT_APP_BACKEND_URL;

/**
 * Componente de Ledger de Comissões
 * Mostra: Previsto, Aprovado, Pago e histórico
 */
function LedgerComissoes({ onRequestWithdraw }) {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [ledger, setLedger] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchLedger();
  }, []);

  const fetchLedger = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/api/comissoes/meu-ledger`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLedger(res.data);
      setError(null);
    } catch (err) {
      console.error('Erro ao carregar ledger:', err);
      setError('Não foi possível carregar as comissões');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value || 0);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR');
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-500/20 text-yellow-400',
      approved: 'bg-blue-500/20 text-blue-400',
      paid: 'bg-green-500/20 text-green-400',
      cancelled: 'bg-red-500/20 text-red-400'
    };
    const labels = {
      pending: 'Pendente',
      approved: 'Aprovado',
      paid: 'Pago',
      cancelled: 'Cancelado'
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs ${styles[status] || 'bg-slate-500/20 text-slate-400'}`}>
        {labels[status] || status}
      </span>
    );
  };

  if (loading) {
    return (
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="py-8 flex items-center justify-center">
          <RefreshCw className="w-6 h-6 text-slate-400 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="py-8 text-center">
          <p className="text-slate-400">{error}</p>
          <Button variant="outline" onClick={fetchLedger} className="mt-4">
            Tentar novamente
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6" data-testid="ledger-comissoes">
      {/* Cards de resumo */}
      <div className="grid md:grid-cols-4 gap-4">
        {/* Previsto */}
        <Card className="bg-gradient-to-br from-blue-900/50 to-blue-800/30 border-blue-700/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <TrendingUp className="w-4 h-4 text-blue-400" />
              </div>
              <span className="text-blue-300 text-sm">Previsto (mensal)</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {formatCurrency(ledger?.resumo?.previsto_mensal)}
            </p>
            <p className="text-blue-400 text-sm mt-1">
              {formatCurrency(ledger?.resumo?.previsto_anual)}/ano
            </p>
          </CardContent>
        </Card>

        {/* Aprovado */}
        <Card className="bg-gradient-to-br from-amber-900/50 to-amber-800/30 border-amber-700/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-amber-500/20 rounded-lg">
                <CheckCircle2 className="w-4 h-4 text-amber-400" />
              </div>
              <span className="text-amber-300 text-sm">Aprovado</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {formatCurrency(ledger?.resumo?.aprovado)}
            </p>
            <p className="text-amber-400 text-sm mt-1">
              Aguardando saque
            </p>
          </CardContent>
        </Card>

        {/* Pago */}
        <Card className="bg-gradient-to-br from-green-900/50 to-green-800/30 border-green-700/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Banknote className="w-4 h-4 text-green-400" />
              </div>
              <span className="text-green-300 text-sm">Pago (total)</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {formatCurrency(ledger?.resumo?.pago_total)}
            </p>
            <p className="text-green-400 text-sm mt-1">
              Recebido na conta
            </p>
          </CardContent>
        </Card>

        {/* Saldo disponível */}
        <Card className="bg-gradient-to-br from-teal-900/50 to-teal-800/30 border-teal-500/50 ring-1 ring-teal-500/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-teal-500/20 rounded-lg">
                <Wallet className="w-4 h-4 text-teal-400" />
              </div>
              <span className="text-teal-300 text-sm">Disponível para saque</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {formatCurrency(ledger?.resumo?.saldo_disponivel)}
            </p>
            {ledger?.resumo?.saldo_disponivel > 0 && onRequestWithdraw && (
              <Button 
                size="sm" 
                className="mt-2 w-full bg-teal-600 hover:bg-teal-700"
                onClick={onRequestWithdraw}
                data-testid="btn-solicitar-saque"
              >
                Solicitar Saque
                <ArrowUpRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Info da carteira */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-slate-400" />
            Sua Carteira
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-bold text-white">{ledger?.carteira?.total_empresas || 0}</p>
              <p className="text-slate-400">empresas ativas</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-teal-400">{ledger?.carteira?.comissao_percentual || 0}%</p>
              <p className="text-slate-400">de comissão</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Histórico de comissões */}
      {ledger?.historico && ledger.historico.length > 0 && (
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-lg text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-slate-400" />
              Histórico Recente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-slate-700">
                  <TableHead className="text-slate-400">Data</TableHead>
                  <TableHead className="text-slate-400">Empresa</TableHead>
                  <TableHead className="text-slate-400">Valor</TableHead>
                  <TableHead className="text-slate-400">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledger.historico.map((item, i) => (
                  <TableRow key={i} className="border-slate-700">
                    <TableCell className="text-slate-300">{formatDate(item.created_at)}</TableCell>
                    <TableCell className="text-white">{item.empresa_nome || 'Empresa'}</TableCell>
                    <TableCell className="text-teal-400 font-medium">{formatCurrency(item.amount)}</TableCell>
                    <TableCell>{getStatusBadge(item.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Saques recentes */}
      {ledger?.saques_recentes && ledger.saques_recentes.length > 0 && (
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-lg text-white flex items-center gap-2">
              <Banknote className="w-5 h-5 text-slate-400" />
              Saques Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-slate-700">
                  <TableHead className="text-slate-400">Data</TableHead>
                  <TableHead className="text-slate-400">Valor</TableHead>
                  <TableHead className="text-slate-400">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledger.saques_recentes.map((saque, i) => (
                  <TableRow key={i} className="border-slate-700">
                    <TableCell className="text-slate-300">{formatDate(saque.created_at)}</TableCell>
                    <TableCell className="text-green-400 font-medium">{formatCurrency(saque.amount)}</TableCell>
                    <TableCell>{getStatusBadge(saque.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Estado vazio */}
      {(!ledger?.historico || ledger.historico.length === 0) && (!ledger?.saques_recentes || ledger.saques_recentes.length === 0) && (
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="py-8 text-center">
            <Wallet className="w-12 h-12 text-slate-500 mx-auto mb-3" />
            <p className="text-slate-400">Nenhuma transação registrada ainda.</p>
            <p className="text-slate-500 text-sm mt-1">
              Suas comissões aparecerão aqui quando você tiver empresas ativas na carteira.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default LedgerComissoes;

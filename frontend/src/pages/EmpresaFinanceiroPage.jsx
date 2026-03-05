import React from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, ArrowLeft, Construction, FileText, DollarSign, Receipt } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import EmpresaSidebar from '@/components/EmpresaSidebar';

export default function EmpresaFinanceiroPage() {
  return (
    <div className="flex min-h-screen bg-slate-100">
      <EmpresaSidebar />
      
      <main className="flex-1 ml-64 p-8" data-testid="empresa-financeiro-page">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <CreditCard className="w-8 h-8 text-teal-600" />
            <h1 className="text-2xl font-bold text-slate-900">Financeiro</h1>
            <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
              Em construção
            </Badge>
          </div>
          <p className="text-slate-600">
            Gerencie faturas, pagamentos e histórico financeiro da sua empresa
          </p>
        </div>

        {/* Placeholder Content */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-dashed border-2 border-slate-300 bg-slate-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-500">
                <Receipt className="w-5 h-5" />
                Faturas
              </CardTitle>
              <CardDescription>Histórico de faturas e boletos</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-20 text-slate-400">
                <Construction className="w-8 h-8 mr-2" />
                <span>Em breve</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-dashed border-2 border-slate-300 bg-slate-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-500">
                <DollarSign className="w-5 h-5" />
                Pagamentos
              </CardTitle>
              <CardDescription>Métodos de pagamento e cobrança</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-20 text-slate-400">
                <Construction className="w-8 h-8 mr-2" />
                <span>Em breve</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-dashed border-2 border-slate-300 bg-slate-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-500">
                <FileText className="w-5 h-5" />
                Notas Fiscais
              </CardTitle>
              <CardDescription>Download de NFe e recibos</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-20 text-slate-400">
                <Construction className="w-8 h-8 mr-2" />
                <span>Em breve</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Info Card */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <CreditCard className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-blue-900 mb-1">Módulo Financeiro</h3>
                <p className="text-blue-700 text-sm">
                  Esta seção está em desenvolvimento. Em breve você poderá visualizar suas faturas, 
                  gerenciar métodos de pagamento e baixar notas fiscais diretamente pelo painel.
                </p>
                <p className="text-blue-600 text-sm mt-2">
                  Para questões financeiras, entre em contato com nosso suporte.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

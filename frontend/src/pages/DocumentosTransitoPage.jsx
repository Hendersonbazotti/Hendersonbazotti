import React from 'react';
import EmpresaSidebar from '@/components/EmpresaSidebar';
import { FileInput, Send, CheckCircle2, Clock, Archive, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

function DocumentosTransitoPage() {
  return (
    <div className="min-h-screen bg-slate-50" data-testid="documentos-transito-page">
      <EmpresaSidebar />
      
      <div className="pl-64">
        <div className="p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <FileInput className="h-7 w-7 text-orange-600" />
                Documentos em Trânsito
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                Hub central de documentos pendentes de envio, assinatura e arquivamento
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Pendentes</p>
                    <p className="text-2xl font-bold text-amber-600">0</p>
                  </div>
                  <Clock className="h-8 w-8 text-amber-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Enviados</p>
                    <p className="text-2xl font-bold text-blue-600">0</p>
                  </div>
                  <Send className="h-8 w-8 text-blue-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Assinados</p>
                    <p className="text-2xl font-bold text-green-600">0</p>
                  </div>
                  <CheckCircle2 className="h-8 w-8 text-green-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Arquivados</p>
                    <p className="text-2xl font-bold text-slate-600">0</p>
                  </div>
                  <Archive className="h-8 w-8 text-slate-300" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Legenda de Status */}
          <Card className="bg-white mb-6">
            <CardContent className="p-4">
              <div className="flex items-center gap-6">
                <span className="text-sm font-medium text-slate-600">Status:</span>
                <div className="flex items-center gap-2">
                  <Badge className="bg-amber-100 text-amber-700">Pendente</Badge>
                  <span className="text-xs text-slate-500">Aguardando ação</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-blue-100 text-blue-700">Enviado</Badge>
                  <span className="text-xs text-slate-500">SMS/Email enviado</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-green-100 text-green-700">Assinado</Badge>
                  <span className="text-xs text-slate-500">Imutável</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-slate-100 text-slate-700">Arquivado</Badge>
                  <span className="text-xs text-slate-500">No Arquivo</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Placeholder content */}
          <Card className="bg-white">
            <CardHeader>
              <CardTitle>Fila de Documentos</CardTitle>
              <CardDescription>
                Documentos gerados pela Campanha, Portal e Biblioteca de Evidências
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <FileInput className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-slate-700 mb-2">Nenhum documento em trânsito</h3>
                <p className="text-slate-500 mb-4">
                  Documentos gerados nas campanhas e no portal aparecerão aqui
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default DocumentosTransitoPage;

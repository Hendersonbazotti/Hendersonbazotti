import React from 'react';
import EmpresaSidebar from '@/components/EmpresaSidebar';
import { Megaphone, FileText, BarChart3, MessageSquare, Send, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

function PortalColaboradorAdminPage() {
  return (
    <div className="min-h-screen bg-slate-50" data-testid="portal-colaborador-admin-page">
      <EmpresaSidebar />
      
      <div className="pl-64">
        <div className="p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <Megaphone className="h-7 w-7 text-purple-600" />
                Portal do Colaborador
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                Gerencie publicações, enquetes e comunicados para os colaboradores
              </p>
            </div>
            <Button className="bg-purple-600 hover:bg-purple-700">
              <Plus className="h-4 w-4 mr-2" />
              Nova Publicação
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Publicações</p>
                    <p className="text-2xl font-bold">0</p>
                  </div>
                  <FileText className="h-8 w-8 text-slate-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Enquetes Ativas</p>
                    <p className="text-2xl font-bold text-purple-600">0</p>
                  </div>
                  <BarChart3 className="h-8 w-8 text-purple-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Sugestões Pendentes</p>
                    <p className="text-2xl font-bold text-amber-600">0</p>
                  </div>
                  <MessageSquare className="h-8 w-8 text-amber-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Respostas Coletadas</p>
                    <p className="text-2xl font-bold text-green-600">0</p>
                  </div>
                  <Send className="h-8 w-8 text-green-300" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Placeholder content */}
          <Card className="bg-white">
            <CardHeader>
              <CardTitle>Publicações Recentes</CardTitle>
              <CardDescription>Gerencie comunicados, enquetes e eventos do portal</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <Megaphone className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-slate-700 mb-2">Nenhuma publicação ainda</h3>
                <p className="text-slate-500 mb-4">
                  Crie comunicados, enquetes e eventos para os colaboradores
                </p>
                <Button className="bg-purple-600 hover:bg-purple-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Primeira Publicação
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default PortalColaboradorAdminPage;

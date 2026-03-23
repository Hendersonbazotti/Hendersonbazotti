import React from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, Calendar, CheckSquare, Bell, 
  ChevronRight, Clock, AlertCircle, CheckCircle2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function PortalComunicados({ publicacoes = [], convocacoes = [], aceites = [], onVerMais }) {
  // Combinar e ordenar por data
  const items = [
    ...publicacoes.map(p => ({ ...p, _tipo: 'publicacao' })),
    ...convocacoes.map(c => ({ ...c, _tipo: 'convocacao' })),
    ...aceites.map(a => ({ ...a, _tipo: 'aceite' }))
  ].sort((a, b) => new Date(b.created_at || b.data) - new Date(a.created_at || a.data)).slice(0, 6);

  const getIcon = (tipo) => {
    switch(tipo) {
      case 'convocacao': return Calendar;
      case 'aceite': return CheckSquare;
      default: return FileText;
    }
  };

  const getColor = (tipo, prioridade) => {
    if (prioridade === 'alta') return 'border-red-300 bg-red-50';
    switch(tipo) {
      case 'convocacao': return 'border-blue-200 bg-blue-50';
      case 'aceite': return 'border-amber-200 bg-amber-50';
      default: return 'border-slate-200 bg-white';
    }
  };

  const getBadge = (item) => {
    if (item.prioridade === 'alta') return <Badge variant="destructive" className="text-xs">Urgente</Badge>;
    if (item._tipo === 'convocacao') return <Badge className="bg-blue-100 text-blue-700 text-xs">Convocação</Badge>;
    if (item._tipo === 'aceite') return <Badge className="bg-amber-100 text-amber-700 text-xs">Pendente</Badge>;
    if (item.tipo === 'comunicado') return <Badge className="bg-slate-100 text-slate-700 text-xs">Comunicado</Badge>;
    return <Badge variant="outline" className="text-xs">Notícia</Badge>;
  };

  if (items.length === 0) {
    return (
      <Card data-testid="comunicados-section">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bell className="w-5 h-5 text-blue-600" />
            Avisos e Comunicados
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-slate-500">
            <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Nenhum comunicado no momento</p>
            <p className="text-xs text-slate-400 mt-1">Você será notificado quando houver novidades</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="comunicados-section">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bell className="w-5 h-5 text-blue-600" />
            Avisos e Comunicados
          </CardTitle>
          {items.length > 3 && (
            <Button variant="ghost" size="sm" className="text-blue-600 text-xs">
              Ver todos
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-3">
          {items.slice(0, 4).map((item, idx) => {
            const Icon = getIcon(item._tipo);
            return (
              <div 
                key={item.id || idx}
                className={`p-4 rounded-lg border ${getColor(item._tipo, item.prioridade)} hover:shadow-sm transition-shadow cursor-pointer`}
                onClick={() => onVerMais?.(item)}
                data-testid={`comunicado-item-${idx}`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${item.prioridade === 'alta' ? 'bg-red-100' : item._tipo === 'convocacao' ? 'bg-blue-100' : 'bg-slate-100'}`}>
                    <Icon className={`w-4 h-4 ${item.prioridade === 'alta' ? 'text-red-600' : item._tipo === 'convocacao' ? 'text-blue-600' : 'text-slate-600'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {getBadge(item)}
                      <span className="text-xs text-slate-400">
                        {new Date(item.created_at || item.data).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    <h4 className="font-medium text-slate-900 text-sm line-clamp-1">{item.titulo}</h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {item.resumo || item.descricao || item.conteudo?.substring(0, 100)}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

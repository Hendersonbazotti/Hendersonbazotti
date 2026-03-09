import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Calendar, CheckCircle2, ChevronRight, Clock, 
  BarChart3, ClipboardList, Play
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

export default function PortalCampanhas({ campanhas = [], enquetes = [], onResponderEnquete, onResponderCampanha }) {
  const campanhasAtivas = campanhas.filter(c => c.status === 'ativa');
  const enquetesAtivas = enquetes.filter(e => !e.respondida);

  const totalPendentes = campanhasAtivas.length + enquetesAtivas.length;

  if (totalPendentes === 0) {
    return (
      <Card data-testid="campanhas-section">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ClipboardList className="w-5 h-5 text-teal-600" />
            Campanhas e Avaliações
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-slate-500">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-green-400" />
            <p className="text-sm font-medium text-green-600">Tudo em dia!</p>
            <p className="text-xs text-slate-400 mt-1">Nenhuma avaliação pendente</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-teal-200" data-testid="campanhas-section">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ClipboardList className="w-5 h-5 text-teal-600" />
            Campanhas e Avaliações
          </CardTitle>
          {totalPendentes > 0 && (
            <Badge className="bg-teal-100 text-teal-700">
              {totalPendentes} pendente{totalPendentes > 1 ? 's' : ''}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-4">
        {/* Campanhas */}
        {campanhasAtivas.map((camp, idx) => (
          <div 
            key={camp.id || idx}
            className="p-4 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-lg border border-teal-200"
            data-testid={`campanha-item-${idx}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Badge className="bg-teal-600 text-white text-xs">Avaliação</Badge>
                  {camp.prazo && (
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Até {new Date(camp.prazo).toLocaleDateString('pt-BR')}
                    </span>
                  )}
                </div>
                <h4 className="font-semibold text-slate-900">{camp.nome}</h4>
                <p className="text-sm text-slate-600 mt-1">{camp.descricao}</p>
              </div>
              <Button 
                className="bg-teal-600 hover:bg-teal-700 flex-shrink-0"
                onClick={() => onResponderCampanha?.(camp)}
                data-testid={`btn-responder-campanha-${idx}`}
              >
                <Play className="w-4 h-4 mr-2" />
                Participar
              </Button>
            </div>
          </div>
        ))}

        {/* Enquetes */}
        {enquetesAtivas.map((enq, idx) => (
          <div 
            key={enq.id || idx}
            className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-200"
            data-testid={`enquete-item-${idx}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Badge className="bg-purple-600 text-white text-xs">
                    <BarChart3 className="w-3 h-3 mr-1" />
                    Enquete
                  </Badge>
                  <span className="text-xs text-slate-500">
                    {enq.perguntas?.length || 0} pergunta(s)
                  </span>
                </div>
                <h4 className="font-semibold text-slate-900">{enq.titulo}</h4>
                <p className="text-sm text-slate-600 mt-1">{enq.descricao}</p>
              </div>
              <Button 
                className="bg-purple-600 hover:bg-purple-700 flex-shrink-0"
                onClick={() => onResponderEnquete?.(enq)}
                data-testid={`btn-responder-enquete-${idx}`}
              >
                Responder
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

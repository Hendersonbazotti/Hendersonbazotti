import React, { useState } from 'react';
import { 
  History, FileText, GraduationCap, ClipboardCheck, 
  Calendar, ChevronRight, Download, Eye, CheckCircle2,
  Clock, Award, Shield, FileSignature
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

/**
 * PortalHistoricos - Componente de históricos do colaborador
 * Exibe: treinamentos concluídos, políticas aceitas, avaliações realizadas
 */
export default function PortalHistoricos({ 
  treinamentos = [], 
  politicasAceitas = [], 
  avaliacoes = [],
  onVerCertificado,
  onVerDocumento 
}) {
  const [activeTab, setActiveTab] = useState('treinamentos');

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Card className="bg-slate-800/50 border-slate-700" data-testid="portal-historicos">
      <CardHeader className="pb-3">
        <CardTitle className="text-white flex items-center gap-2">
          <History className="h-5 w-5 text-teal-400" />
          Meus Históricos
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-3 mb-4 bg-slate-700/50">
            <TabsTrigger 
              value="treinamentos"
              className="data-[state=active]:bg-teal-600 data-[state=active]:text-white"
              data-testid="tab-treinamentos"
            >
              <GraduationCap className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Treinamentos</span>
              {treinamentos.length > 0 && (
                <Badge className="ml-1 bg-slate-600 text-xs">{treinamentos.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger 
              value="politicas"
              className="data-[state=active]:bg-teal-600 data-[state=active]:text-white"
              data-testid="tab-politicas"
            >
              <FileSignature className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Políticas</span>
              {politicasAceitas.length > 0 && (
                <Badge className="ml-1 bg-slate-600 text-xs">{politicasAceitas.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger 
              value="avaliacoes"
              className="data-[state=active]:bg-teal-600 data-[state=active]:text-white"
              data-testid="tab-avaliacoes"
            >
              <ClipboardCheck className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Avaliações</span>
              {avaliacoes.length > 0 && (
                <Badge className="ml-1 bg-slate-600 text-xs">{avaliacoes.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Treinamentos Concluídos */}
          <TabsContent value="treinamentos" className="mt-0">
            {treinamentos.length === 0 ? (
              <div className="text-center py-8">
                <GraduationCap className="h-12 w-12 mx-auto mb-3 text-amber-400" />
                <p className="text-amber-300 font-medium">Nenhum treinamento concluído ainda</p>
                <p className="text-sm text-teal-400 mt-2">
                  Complete seus treinamentos para ver aqui
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                {treinamentos.map((item, idx) => (
                  <div 
                    key={item.id || idx}
                    className="bg-slate-700/50 rounded-lg p-4 hover:bg-slate-700 transition-colors"
                    data-testid={`treinamento-item-${idx}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-green-400 flex-shrink-0" />
                          <h4 className="text-white font-medium truncate">
                            {item.curso || item.titulo || item.name}
                          </h4>
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-slate-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(item.data_conclusao || item.completed_at)}
                          </span>
                          {item.carga_horaria && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {item.carga_horaria}h
                            </span>
                          )}
                          {item.nota && (
                            <Badge className="bg-green-600/20 text-green-400 text-xs">
                              Nota: {item.nota}%
                            </Badge>
                          )}
                        </div>
                      </div>
                      {item.certificado_id && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-teal-400 hover:text-teal-300"
                          onClick={() => onVerCertificado?.(item.certificado_id)}
                          data-testid={`ver-certificado-${idx}`}
                        >
                          <Award className="h-4 w-4 mr-1" />
                          Certificado
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Políticas Aceitas */}
          <TabsContent value="politicas" className="mt-0">
            {politicasAceitas.length === 0 ? (
              <div className="text-center py-8">
                <FileSignature className="h-12 w-12 mx-auto mb-3 text-amber-400" />
                <p className="text-amber-300 font-medium">Nenhuma política aceita registrada</p>
                <p className="text-sm text-teal-400 mt-2">
                  Suas políticas assinadas aparecerão aqui
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                {politicasAceitas.map((item, idx) => (
                  <div 
                    key={item.id || idx}
                    className="bg-slate-700/50 rounded-lg p-4 hover:bg-slate-700 transition-colors"
                    data-testid={`politica-item-${idx}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-amber-400 flex-shrink-0" />
                          <h4 className="text-white font-medium truncate">
                            {item.titulo || item.documento_titulo || item.name}
                          </h4>
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-slate-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Aceito em: {formatDateTime(item.aceito_em || item.signed_at)}
                          </span>
                        </div>
                        {item.versao && (
                          <Badge variant="outline" className="mt-2 text-slate-400 border-slate-600 text-xs">
                            Versão {item.versao}
                          </Badge>
                        )}
                      </div>
                      {item.documento_url && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-slate-400 hover:text-white"
                          onClick={() => onVerDocumento?.(item)}
                          data-testid={`ver-documento-${idx}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Avaliações Realizadas */}
          <TabsContent value="avaliacoes" className="mt-0">
            {avaliacoes.length === 0 ? (
              <div className="text-center py-8">
                <ClipboardCheck className="h-12 w-12 mx-auto mb-3 text-amber-400" />
                <p className="text-amber-300 font-medium">Nenhuma avaliação realizada</p>
                <p className="text-sm text-teal-400 mt-2">
                  Suas avaliações NR-1 aparecerão aqui
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                {avaliacoes.map((item, idx) => (
                  <div 
                    key={item.id || idx}
                    className="bg-slate-700/50 rounded-lg p-4 hover:bg-slate-700 transition-colors"
                    data-testid={`avaliacao-item-${idx}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <ClipboardCheck className="h-4 w-4 text-blue-400 flex-shrink-0" />
                          <h4 className="text-white font-medium truncate">
                            {item.campanha_titulo || item.titulo || 'Avaliação NR-1'}
                          </h4>
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-slate-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDateTime(item.respondido_em || item.completed_at)}
                          </span>
                        </div>
                        {item.nivel_risco && (
                          <Badge 
                            className={`mt-2 text-xs ${
                              item.nivel_risco === 'alto' ? 'bg-red-600/20 text-red-400' :
                              item.nivel_risco === 'medio' ? 'bg-amber-600/20 text-amber-400' :
                              'bg-green-600/20 text-green-400'
                            }`}
                          >
                            Risco {item.nivel_risco}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

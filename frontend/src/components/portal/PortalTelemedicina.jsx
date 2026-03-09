import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Heart, UserPlus, CheckCircle2, Clock, Users,
  Phone, ChevronRight, Star, ArrowRight
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function PortalTelemedicina({ familiares = [], onCadastrarFamiliar }) {
  const familiaresAprovados = familiares.filter(f => f.status === 'aprovado');
  const familiaresPendentes = familiares.filter(f => f.status !== 'aprovado');

  return (
    <Card className="bg-gradient-to-br from-rose-50 via-pink-50 to-white border-rose-200 overflow-hidden relative" data-testid="telemedicina-section">
      {/* Decorative element */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-rose-100 rounded-full -translate-y-1/2 translate-x-1/2 opacity-50" />
      
      <CardHeader className="pb-2 relative">
        <CardTitle className="flex items-center gap-2 text-lg">
          <div className="p-2 bg-rose-100 rounded-lg">
            <Heart className="w-5 h-5 text-rose-600" />
          </div>
          Telemedicina 24h
        </CardTitle>
      </CardHeader>
      <CardContent className="relative">
        {/* CTA Principal */}
        <Link to="/portal-colaborador/telemedicina" className="block">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-rose-100 mb-4 hover:shadow-md transition-shadow cursor-pointer group">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <h4 className="font-semibold text-slate-900 group-hover:text-rose-600 transition-colors">
                  Consultas ilimitadas para sua família
                </h4>
                <p className="text-sm text-slate-600 mt-1">
                  Médicos disponíveis <strong>24 horas</strong>, 7 dias por semana. 
                  Sem agendamento, sem filas.
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Ilimitado
                  </Badge>
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    <Clock className="w-3 h-3 mr-1" />
                    24 horas
                  </Badge>
                  <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                    <Phone className="w-3 h-3 mr-1" />
                    Por vídeo
                  </Badge>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-rose-500 transition-colors" />
            </div>
          </div>
        </Link>

        {/* Familiares cadastrados */}
        {familiares.length > 0 && (
          <div className="mb-4">
            <h5 className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Meus Familiares ({familiares.length})
            </h5>
            <div className="space-y-2">
              {familiares.slice(0, 3).map((fam, idx) => (
                <div 
                  key={idx}
                  className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-100"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-rose-100 rounded-full flex items-center justify-center">
                      <Heart className="w-4 h-4 text-rose-500" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{fam.nome_completo}</p>
                      <p className="text-xs text-slate-500">{fam.parentesco}</p>
                    </div>
                  </div>
                  <Badge 
                    variant={fam.status === 'aprovado' ? 'default' : 'secondary'}
                    className={fam.status === 'aprovado' ? 'bg-green-100 text-green-700' : ''}
                  >
                    {fam.status === 'aprovado' ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Ativo
                      </>
                    ) : (
                      <>
                        <Clock className="w-3 h-3 mr-1" />
                        Pendente
                      </>
                    )}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Botões de ação */}
        <div className="space-y-2">
          <Link to="/portal-colaborador/telemedicina" className="block">
            <Button 
              className="w-full bg-rose-500 hover:bg-rose-600 shadow-md"
              data-testid="btn-ver-beneficios"
            >
              <Heart className="w-4 h-4 mr-2" />
              Ver benefícios e aderir
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
          
          {familiares.length > 0 && (
            <Button 
              variant="outline"
              className="w-full border-rose-200 text-rose-600 hover:bg-rose-50"
              onClick={onCadastrarFamiliar}
              data-testid="btn-cadastrar-familiar"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Cadastrar mais um familiar
            </Button>
          )}
        </div>
        
        <p className="text-xs text-center text-slate-500 mt-3">
          Desconto em folha • Aprovação em até 48h
        </p>
      </CardContent>
    </Card>
  );
}

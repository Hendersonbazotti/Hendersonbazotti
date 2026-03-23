import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Award, GraduationCap, ChevronRight, Calendar, 
  Download, ExternalLink, Trophy
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function PortalCertificados({ certificados = [] }) {
  if (certificados.length === 0) {
    return (
      <Card className="border-purple-200 bg-purple-50/30" data-testid="certificados-section">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Award className="w-5 h-5 text-purple-600" />
            Meus Certificados
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-slate-500">
            <GraduationCap className="w-12 h-12 mx-auto mb-3 text-purple-300" />
            <p className="text-sm">Nenhum certificado emitido</p>
            <p className="text-xs text-slate-400 mt-1">Complete treinamentos para obter certificados</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-purple-200 bg-purple-50/30" data-testid="certificados-section">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Award className="w-5 h-5 text-purple-600" />
            Meus Certificados
          </CardTitle>
          <Badge className="bg-purple-100 text-purple-700">
            <Trophy className="w-3 h-3 mr-1" />
            {certificados.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-2">
          {certificados.slice(0, 4).map((cert, idx) => (
            <Link
              key={idx}
              to={`/certificado/${cert.treinamento_id}`}
              className="flex items-center justify-between p-3 bg-white rounded-lg border border-purple-100 hover:border-purple-300 hover:shadow-sm transition-all group"
              data-testid={`certificado-item-${idx}`}
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg group-hover:bg-purple-200 transition-colors">
                  <Award className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900 group-hover:text-purple-700 transition-colors">
                    {cert.curso}
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(cert.data_conclusao).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4 text-slate-400 group-hover:text-purple-600 transition-colors" />
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-purple-600 transition-colors" />
              </div>
            </Link>
          ))}
        </div>
        
        {certificados.length > 4 && (
          <Button variant="ghost" className="w-full mt-3 text-purple-600 hover:text-purple-700 hover:bg-purple-50">
            Ver todos os certificados
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

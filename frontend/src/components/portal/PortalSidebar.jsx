import React from 'react';
import { 
  Lightbulb, MessageSquare, AlertTriangle, Send,
  Shield, Phone, Mail, HelpCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function PortalSidebar({ 
  colaborador, 
  onDenuncia, 
  onSugestao 
}) {
  return (
    <div className="space-y-4" data-testid="portal-sidebar">
      {/* Canal de Denúncias */}
      <Card className="border-amber-200 bg-amber-50/50">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            Canal de Denúncias
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-sm text-slate-600 mb-3">
            Relate situações de assédio, discriminação ou outras irregularidades.
          </p>
          <Button 
            variant="outline" 
            className="w-full border-amber-300 text-amber-700 hover:bg-amber-100"
            onClick={onDenuncia}
            data-testid="btn-denuncia"
          >
            <MessageSquare className="w-4 h-4 mr-2" />
            Fazer Denúncia
          </Button>
          <p className="text-xs text-slate-500 mt-2 text-center">
            <Shield className="w-3 h-3 inline mr-1" />
            Pode ser anônima
          </p>
        </CardContent>
      </Card>

      {/* Caixa de Sugestões */}
      <Card className="border-green-200 bg-green-50/50">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Lightbulb className="w-5 h-5 text-green-600" />
            Caixa de Sugestões
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-sm text-slate-600 mb-3">
            Tem uma ideia para melhorar nosso ambiente de trabalho?
          </p>
          <Button 
            variant="outline" 
            className="w-full border-green-300 text-green-700 hover:bg-green-100"
            onClick={onSugestao}
            data-testid="btn-sugestao"
          >
            <Send className="w-4 h-4 mr-2" />
            Enviar Sugestão
          </Button>
        </CardContent>
      </Card>

      {/* Contato RH */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <HelpCircle className="w-5 h-5 text-blue-600" />
            Precisa de Ajuda?
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-2">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Mail className="w-4 h-4 text-slate-400" />
            <span>rh@{colaborador?.empresa?.toLowerCase().replace(/\s/g, '') || 'empresa'}.com.br</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Phone className="w-4 h-4 text-slate-400" />
            <span>(49) 9 9914-2474</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

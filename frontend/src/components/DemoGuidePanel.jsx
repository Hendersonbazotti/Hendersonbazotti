import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Users, Settings, Play, Save, AlertTriangle, 
  TrendingDown, Minus, TrendingUp, Info
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Slider } from '../components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

const API = process.env.REACT_APP_BACKEND_URL;

const RISK_OPTIONS = [
  { value: 'low', label: 'Baixo', color: 'bg-green-500', icon: TrendingDown },
  { value: 'medium', label: 'Médio', color: 'bg-yellow-500', icon: Minus },
  { value: 'high', label: 'Alto', color: 'bg-red-500', icon: TrendingUp }
];

export default function DemoGuidePanel({ campaignId, onSimulatorOpen }) {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sectorsConfig, setSectorsConfig] = useState([]);
  const [originalConfig, setOriginalConfig] = useState([]);
  
  useEffect(() => {
    if (campaignId) {
      fetchGuideConfig();
    }
  }, [campaignId, token]);

  const fetchGuideConfig = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/demo/guide/${campaignId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const config = res.data.sectors_config || [];
      setSectorsConfig(config);
      setOriginalConfig(JSON.parse(JSON.stringify(config)));
    } catch (error) {
      console.error('Error fetching guide:', error);
      toast.error('Erro ao carregar configuração de guia');
    } finally {
      setLoading(false);
    }
  };

  const handleRespondentsChange = (sectorId, value) => {
    setSectorsConfig(prev => prev.map(s => 
      s.sector_id === sectorId 
        ? { ...s, respondents_count: value }
        : s
    ));
  };

  const handleRiskChange = (sectorId, value) => {
    setSectorsConfig(prev => prev.map(s => 
      s.sector_id === sectorId 
        ? { ...s, target_risk: value }
        : s
    ));
  };

  const handleSaveGuide = async () => {
    try {
      setSaving(true);
      await axios.post(`${API}/api/demo/guide`, {
        campaign_id: campaignId,
        sectors_config: sectorsConfig
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Guia salvo com sucesso!');
      setOriginalConfig(JSON.parse(JSON.stringify(sectorsConfig)));
    } catch (error) {
      toast.error('Erro ao salvar guia');
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = JSON.stringify(sectorsConfig) !== JSON.stringify(originalConfig);

  const totalRespondents = sectorsConfig.reduce((sum, s) => sum + (s.respondents_count || 0), 0);
  const totalEmployees = sectorsConfig.reduce((sum, s) => sum + (s.total_employees || 0), 0);

  if (loading) {
    return (
      <Card className="bg-gradient-to-r from-purple-900/50 to-indigo-900/50 border-purple-500/30">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-r from-purple-900/50 to-indigo-900/50 border-purple-500/30 mb-6">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              <Settings className="h-5 w-5 text-purple-400" />
              Modo Demonstração – Teste Guiado
            </CardTitle>
            <CardDescription className="text-purple-200 mt-1">
              Defina quantos colaboradores responderão por setor e o perfil de risco desejado
            </CardDescription>
          </div>
          <Badge className="bg-purple-500 text-white">DEMO</Badge>
        </div>
      </CardHeader>
      <CardContent>
        {/* Summary Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-slate-800/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm">Total Colaboradores</p>
            <p className="text-2xl font-bold text-white">{totalEmployees}</p>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm">Responderão</p>
            <p className="text-2xl font-bold text-purple-400">{totalRespondents}</p>
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-blue-400 mt-0.5" />
            <div className="text-sm text-blue-200">
              <p className="font-medium mb-1">Como funciona:</p>
              <ul className="list-disc list-inside space-y-1 text-blue-300">
                <li>Configure quantos colaboradores de cada setor responderão</li>
                <li>Defina o perfil de risco desejado (Baixo/Médio/Alto)</li>
                <li>Salve o guia e abra o simulador</li>
                <li>As respostas serão registradas automaticamente a cada 4 segundos</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Sectors Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {sectorsConfig.map((sector) => (
            <div 
              key={sector.sector_id}
              className="bg-slate-800/70 rounded-lg p-4 border border-slate-700"
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-white">{sector.sector_name}</h4>
                <Badge variant="outline" className="border-slate-500 text-slate-300">
                  {sector.total_employees} colab.
                </Badge>
              </div>
              
              {/* Respondents Slider */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-400">Responderão:</span>
                  <span className="text-sm font-medium text-purple-400">
                    {sector.respondents_count || 0} / {sector.total_employees}
                  </span>
                </div>
                <Slider
                  value={[sector.respondents_count || 0]}
                  max={sector.total_employees}
                  step={1}
                  onValueChange={(value) => handleRespondentsChange(sector.sector_id, value[0])}
                  className="w-full"
                />
              </div>
              
              {/* Risk Select */}
              <div>
                <span className="text-sm text-slate-400 block mb-2">Resultado desejado:</span>
                <Select 
                  value={sector.target_risk || 'medium'}
                  onValueChange={(value) => handleRiskChange(sector.sector_id, value)}
                >
                  <SelectTrigger className="w-full bg-slate-700 border-slate-600">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RISK_OPTIONS.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${opt.color}`} />
                          {opt.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-700">
          <div className="text-sm text-slate-400">
            {hasChanges && (
              <span className="text-amber-400 flex items-center gap-1">
                <AlertTriangle className="h-4 w-4" />
                Alterações não salvas
              </span>
            )}
          </div>
          <div className="flex gap-3">
            <Button
              onClick={handleSaveGuide}
              disabled={saving || !hasChanges}
              variant="outline"
              className="border-purple-500 text-purple-400 hover:bg-purple-500/20"
            >
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Salvando...' : 'Salvar Guia'}
            </Button>
            <Button
              onClick={onSimulatorOpen}
              className="bg-purple-600 hover:bg-purple-700"
              data-testid="open-simulator-btn"
            >
              <Play className="h-4 w-4 mr-2" />
              Abrir Simulador (10 celulares)
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

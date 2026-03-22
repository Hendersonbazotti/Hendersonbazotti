import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Calculator, TrendingUp, TrendingDown, Target, DollarSign,
  Users, Building2, Percent, Gift, Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const API = process.env.REACT_APP_BACKEND_URL;

/**
 * Componente de Simulador de Ganhos - REGRAS OFICIAIS PADRONIZADAS
 * - Contabilidade: 20% comissão recorrente mensal
 * - Representante: 20% comissão recorrente mensal + R$ 400 bônus primeira ativação
 */
function SimuladorGanhos({ tipo = 'contabilidade' }) {
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState(null);
  
  // Comissão padrão é 20% para ambos (REGRA OFICIAL)
  const comissaoPadrao = 20;
  
  const [params, setParams] = useState({
    numEmpresas: 10,
    colaboradoresMedio: 50,
    precoPorColaborador: 3.90,
    comissaoPercentual: comissaoPadrao,
    // Para representante: número de contabilidades novas (para calcular bônus)
    numContabilidadesNovas: tipo === 'representante' ? 3 : 0
  });

  const handleSimular = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/comissoes/simular`, {
        num_empresas: params.numEmpresas,
        colaboradores_medio: params.colaboradoresMedio,
        preco_por_colaborador: params.precoPorColaborador,
        comissao_percentual: params.comissaoPercentual,
        incluir_niveis: false
      });
      setResultado(res.data);
    } catch (err) {
      console.error('Erro ao simular:', err);
    } finally {
      setLoading(false);
    }
  };

  // Simular automaticamente quando parâmetros mudam
  useEffect(() => {
    const timeout = setTimeout(() => {
      handleSimular();
    }, 300);
    return () => clearTimeout(timeout);
  }, [params.numEmpresas, params.colaboradoresMedio, params.precoPorColaborador, params.comissaoPercentual]);

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  // Calcular bônus de primeira ativação para representante
  const bonusPrimeiraAtivacao = tipo === 'representante' ? params.numContabilidadesNovas * 400 : 0;

  return (
    <Card className="bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700" data-testid="simulador-ganhos">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Calculator className="w-5 h-5 text-teal-400" />
          Simulador de Ganhos
        </CardTitle>
        <CardDescription className="text-slate-400">
          Calcule seu potencial de ganhos como {tipo === 'contabilidade' ? 'parceiro contábil' : 'representante'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Regras de Comissão */}
        <div className="bg-teal-500/10 border border-teal-500/30 rounded-lg p-4">
          <h4 className="text-teal-400 font-semibold mb-2 flex items-center gap-2">
            <Percent className="w-4 h-4" />
            Regras de Comissão Oficiais
          </h4>
          {tipo === 'contabilidade' ? (
            <p className="text-slate-300 text-sm">
              <strong className="text-white">20% de comissão recorrente mensal</strong> sobre o valor 
              das empresas ativas atribuídas à sua contabilidade.
            </p>
          ) : (
            <div className="text-slate-300 text-sm space-y-2">
              <p>
                <strong className="text-white">20% de comissão recorrente mensal</strong> sobre o valor 
                das empresas ativas atribuídas a você.
              </p>
              <p className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-yellow-400" />
                <span>
                  <strong className="text-yellow-400">Bônus R$ 400</strong> na primeira ativação 
                  da primeira empresa de cada contabilidade vinculada a você.
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Inputs */}
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <Label className="text-slate-300 flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Nº de Empresas Ativas
            </Label>
            <div className="flex items-center gap-3 mt-2">
              <Slider
                value={[params.numEmpresas]}
                onValueChange={(v) => setParams({...params, numEmpresas: v[0]})}
                min={1}
                max={100}
                step={1}
                className="flex-1"
              />
              <Input
                type="number"
                value={params.numEmpresas}
                onChange={(e) => setParams({...params, numEmpresas: parseInt(e.target.value) || 1})}
                className="w-20 bg-slate-700 border-slate-600 text-white"
                data-testid="input-num-empresas"
              />
            </div>
          </div>

          <div>
            <Label className="text-slate-300 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Colaboradores por Empresa (média)
            </Label>
            <div className="flex items-center gap-3 mt-2">
              <Slider
                value={[params.colaboradoresMedio]}
                onValueChange={(v) => setParams({...params, colaboradoresMedio: v[0]})}
                min={10}
                max={500}
                step={10}
                className="flex-1"
              />
              <Input
                type="number"
                value={params.colaboradoresMedio}
                onChange={(e) => setParams({...params, colaboradoresMedio: parseInt(e.target.value) || 10})}
                className="w-20 bg-slate-700 border-slate-600 text-white"
                data-testid="input-colaboradores"
              />
            </div>
          </div>

          <div>
            <Label className="text-slate-300 flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              Preço por Colaborador/mês
            </Label>
            <Input
              type="number"
              step="0.10"
              value={params.precoPorColaborador}
              onChange={(e) => setParams({...params, precoPorColaborador: parseFloat(e.target.value) || 0})}
              className="mt-2 bg-slate-700 border-slate-600 text-white"
              data-testid="input-preco"
            />
          </div>

          {/* Bônus de Primeira Ativação - Apenas para Representante */}
          {tipo === 'representante' && (
            <div>
              <Label className="text-slate-300 flex items-center gap-2">
                <Gift className="w-4 h-4 text-yellow-400" />
                Contabilidades Novas (bônus R$ 400/cada)
              </Label>
              <div className="flex items-center gap-3 mt-2">
                <Slider
                  value={[params.numContabilidadesNovas]}
                  onValueChange={(v) => setParams({...params, numContabilidadesNovas: v[0]})}
                  min={0}
                  max={20}
                  step={1}
                  className="flex-1"
                />
                <Input
                  type="number"
                  value={params.numContabilidadesNovas}
                  onChange={(e) => setParams({...params, numContabilidadesNovas: parseInt(e.target.value) || 0})}
                  className="w-20 bg-slate-700 border-slate-600 text-white"
                  data-testid="input-contabilidades-novas"
                />
              </div>
              <p className="text-slate-500 text-xs mt-1">
                Bônus pago 1x por contabilidade na primeira empresa ativada
              </p>
            </div>
          )}
        </div>

        {/* Comissão Fixa (20%) */}
        <div className="bg-slate-700/30 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-medium">Comissão Padrão</p>
              <p className="text-slate-400 text-sm">Taxa oficial do programa de parceiros</p>
            </div>
            <div className="text-3xl font-bold text-teal-400">{comissaoPadrao}%</div>
          </div>
        </div>

        {/* Resultados */}
        {resultado && (
          <div className="space-y-4 pt-4 border-t border-slate-700">
            <div className="grid grid-cols-3 gap-4">
              {/* Conservador */}
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown className="w-4 h-4 text-amber-400" />
                  <span className="text-amber-400 text-sm font-medium">Conservador</span>
                </div>
                <p className="text-slate-400 text-xs mb-1">{resultado.cenarios.conservador.empresas} empresas</p>
                <p className="text-2xl font-bold text-white">
                  {formatCurrency(resultado.cenarios.conservador.mensal)}
                </p>
                <p className="text-slate-400 text-sm">/mês</p>
                <p className="text-amber-400 text-sm mt-2">
                  {formatCurrency(resultado.cenarios.conservador.anual)}/ano
                </p>
              </div>

              {/* Realista */}
              <div className="bg-teal-500/10 border border-teal-500/30 rounded-lg p-4 ring-2 ring-teal-500/50">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-4 h-4 text-teal-400" />
                  <span className="text-teal-400 text-sm font-medium">Realista</span>
                </div>
                <p className="text-slate-400 text-xs mb-1">{resultado.cenarios.realista.empresas} empresas</p>
                <p className="text-3xl font-bold text-white">
                  {formatCurrency(resultado.cenarios.realista.mensal)}
                </p>
                <p className="text-slate-400 text-sm">/mês</p>
                <p className="text-teal-400 text-sm mt-2 font-semibold">
                  {formatCurrency(resultado.cenarios.realista.anual)}/ano
                </p>
              </div>

              {/* Agressivo */}
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-green-400" />
                  <span className="text-green-400 text-sm font-medium">Agressivo</span>
                </div>
                <p className="text-slate-400 text-xs mb-1">{resultado.cenarios.agressivo.empresas} empresas</p>
                <p className="text-2xl font-bold text-white">
                  {formatCurrency(resultado.cenarios.agressivo.mensal)}
                </p>
                <p className="text-slate-400 text-sm">/mês</p>
                <p className="text-green-400 text-sm mt-2">
                  {formatCurrency(resultado.cenarios.agressivo.anual)}/ano
                </p>
              </div>
            </div>

            {/* Bônus de Primeira Ativação para Representante */}
            {tipo === 'representante' && bonusPrimeiraAtivacao > 0 && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Gift className="w-5 h-5 text-yellow-400" />
                    <div>
                      <p className="text-white font-medium">Bônus de Primeira Ativação</p>
                      <p className="text-slate-400 text-sm">
                        {params.numContabilidadesNovas} contabilidade{params.numContabilidadesNovas > 1 ? 's' : ''} × R$ 400
                      </p>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-yellow-400">
                    {formatCurrency(bonusPrimeiraAtivacao)}
                  </p>
                </div>
                <p className="text-slate-500 text-xs mt-2">
                  * Bônus único por contabilidade, pago quando a 1ª empresa dela ativa
                </p>
              </div>
            )}

            {/* Detalhes */}
            <div className="bg-slate-700/30 rounded-lg p-4">
              <p className="text-slate-400 text-sm">
                <Sparkles className="w-4 h-4 inline mr-1 text-yellow-400" />
                Com <strong className="text-white">{params.numEmpresas} empresas</strong> de em média{' '}
                <strong className="text-white">{params.colaboradoresMedio} colaboradores</strong> cada,
                a <strong className="text-white">{comissaoPadrao}%</strong> de comissão sobre{' '}
                <strong className="text-white">R$ {params.precoPorColaborador.toFixed(2)}</strong>/colaborador.
              </p>
              {tipo === 'representante' && bonusPrimeiraAtivacao > 0 && (
                <p className="text-yellow-400 text-sm mt-2">
                  + <strong>{formatCurrency(bonusPrimeiraAtivacao)}</strong> de bônus de primeira ativação 
                  ({params.numContabilidadesNovas} contabilidades novas)
                </p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default SimuladorGanhos;

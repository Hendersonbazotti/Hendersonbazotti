import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PERGUNTAS = [
  "Minha carga de trabalho está acima do que consigo cumprir no horário normal.",
  "Sinto pressão constante por metas e prazos.",
  "Tenho pouca autonomia para decidir como fazer meu trabalho.",
  "Falta clareza sobre minhas responsabilidades e prioridades.",
  "Recebo cobranças conflitantes de diferentes pessoas.",
  "Sinto que não tenho apoio suficiente do meu gestor.",
  "Sinto falta de apoio e cooperação da equipe.",
  "Sofro ou presencio conflitos interpessoais com frequência.",
  "Já me senti desrespeitado(a), humilhado(a) ou tratado(a) com injustiça.",
  "Tenho medo de punição ao relatar problemas ou dificuldades.",
  "Sinto insegurança quanto ao meu emprego ou estabilidade.",
  "Tenho dificuldade de desligar do trabalho fora do expediente.",
  "Sinto exaustão mental ou emocional após o trabalho.",
  "Sinto que meu trabalho afeta negativamente minha saúde física ou emocional.",
  "O ambiente de trabalho tem ruídos, condições ou organização que aumentam meu estresse."
];

function AvaliacaoPublica() {
  const { empresaId } = useParams();
  const [searchParams] = useSearchParams();
  const [empresa, setEmpresa] = useState(null);
  const [respostas, setRespostas] = useState(Array(15).fill(null));
  const [resultado, setResultado] = useState(null);
  const [loading, setLoading] = useState(false);
  const setor = searchParams.get('setor') || '';
  const turno = searchParams.get('turno') || '';

  useEffect(() => {
    fetchEmpresa();
  }, [empresaId]);

  const fetchEmpresa = async () => {
    try {
      const response = await axios.get(`${API}/empresas/${empresaId}`);
      setEmpresa(response.data);
    } catch (error) {
      console.error('Error fetching empresa:', error);
    }
  };

  const handleResposta = (index, value) => {
    const novasRespostas = [...respostas];
    novasRespostas[index] = parseInt(value);
    setRespostas(novasRespostas);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (respostas.some(r => r === null)) {
      alert('Por favor, responda todas as perguntas.');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/avaliacoes-nr1/publica`, {
        empresa_id: empresaId,
        tipo: 'colaborador_anonima',
        setor: setor || null,
        turno: turno || null,
        respostas
      });
      setResultado(response.data);
    } catch (error) {
      console.error('Error submitting avaliacao:', error);
      alert('Erro ao enviar avaliação. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (resultado) {
    return (
      <div className="min-h-screen bg-slate-50 py-12 px-4" data-testid="resultado-page">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white rounded-lg border border-slate-200 shadow-lg p-8">
            <div className="text-center mb-8">
              {resultado.classificacao === 'baixo' && (
                <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
              )}
              {resultado.classificacao === 'medio' && (
                <AlertTriangle className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
              )}
              {resultado.classificacao === 'alto' && (
                <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
              )}
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Avaliação Concluída!</h2>
              <p className="text-slate-600">Obrigado por participar da avaliação psicossocial.</p>
            </div>

            <div className="bg-slate-50 rounded-lg p-6 mb-6">
              <h3 className="text-xl font-semibold text-slate-900 mb-4">Resultado</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-600">Pontuação Total</p>
                  <p className="text-3xl font-bold text-slate-900">{resultado.pontuacao_total}/45</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Classificação</p>
                  <p className={`text-2xl font-bold ${
                    resultado.classificacao === 'baixo' ? 'text-green-600' :
                    resultado.classificacao === 'medio' ? 'text-yellow-600' :
                    'text-red-600'
                  }`}>
                    {resultado.classificacao.toUpperCase()} RISCO
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-3">Plano de Ação</h3>
              <div className="text-slate-700 whitespace-pre-line">{resultado.plano_acao}</div>
            </div>

            <div className="text-center text-sm text-slate-500">
              <p>Sua resposta foi registrada de forma anônima.</p>
              <p className="mt-2">ID da Avaliação: {resultado.id}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4" data-testid="avaliacao-page">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg border border-slate-200 shadow-lg p-8 mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Avaliação NR-1 Psicossocial</h1>
          <p className="text-slate-600 mb-6">
            {empresa?.name || 'Carregando...'}
          </p>
          {setor && <p className="text-sm text-slate-500">Setor: {setor}</p>}
          {turno && <p className="text-sm text-slate-500">Turno: {turno}</p>}
          
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
            <p className="text-sm text-blue-900">
              <strong>Importante:</strong> Esta avaliação é anônima. Não coletamos seu nome, e-mail ou qualquer informação pessoal.
              Responda com sinceridade para ajudar a melhorar o ambiente de trabalho.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} data-testid="avaliacao-form">
          <div className="space-y-6">
            {PERGUNTAS.map((pergunta, index) => (
              <div key={index} className="bg-white rounded-lg border border-slate-200 p-6" data-testid={`pergunta-${index}`}>
                <h3 className="font-semibold text-slate-900 mb-4">
                  {index + 1}. {pergunta}
                </h3>
                <RadioGroup
                  value={respostas[index]?.toString()}
                  onValueChange={(value) => handleResposta(index, value)}
                  className="space-y-2"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="0" id={`q${index}-0`} data-testid={`pergunta-${index}-opcao-0`} />
                    <Label htmlFor={`q${index}-0`} className="cursor-pointer">0 - Nunca / Muito baixo</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="1" id={`q${index}-1`} data-testid={`pergunta-${index}-opcao-1`} />
                    <Label htmlFor={`q${index}-1`} className="cursor-pointer">1 - Raramente / Baixo</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="2" id={`q${index}-2`} data-testid={`pergunta-${index}-opcao-2`} />
                    <Label htmlFor={`q${index}-2`} className="cursor-pointer">2 - Frequentemente / Médio</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="3" id={`q${index}-3`} data-testid={`pergunta-${index}-opcao-3`} />
                    <Label htmlFor={`q${index}-3`} className="cursor-pointer">3 - Sempre / Alto</Label>
                  </div>
                </RadioGroup>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center">
            <Button
              type="submit"
              disabled={loading || respostas.some(r => r === null)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-12 py-3 text-lg"
              data-testid="submit-avaliacao-btn"
            >
              {loading ? 'Enviando...' : 'Enviar Avaliação'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AvaliacaoPublica;

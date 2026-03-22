import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle2, AlertTriangle, AlertCircle, RefreshCw } from 'lucide-react';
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

function KioskAvaliacao() {
  const { token } = useParams();
  const [tokenData, setTokenData] = useState(null);
  const [respostas, setRespostas] = useState(Array(15).fill(null));
  const [resultado, setResultado] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    validateToken();
  }, [token]);

  const validateToken = async () => {
    try {
      const response = await axios.get(`${API}/avaliacoes-nr1/tokens/${token}/validate`);
      setTokenData(response.data);
    } catch (error) {
      console.error('Error validating token:', error);
      setError(error.response?.data?.detail || 'Token inválido ou expirado');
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
      const response = await axios.post(`${API}/avaliacoes-nr1/kiosk/${token}`, {
        empresa_id: tokenData.empresa.id,
        tipo: 'colaborador_anonima',
        setor: tokenData.setor,
        turno: tokenData.turno,
        respostas
      });
      setResultado(response.data);
    } catch (error) {
      console.error('Error submitting:', error);
      alert('Erro ao enviar avaliação. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleNovaResposta = () => {
    setRespostas(Array(15).fill(null));
    setResultado(null);
    window.scrollTo(0, 0);
  };

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
        <div className="bg-white p-8 rounded-lg border border-red-200 shadow-lg text-center max-w-md">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Link Inválido</h2>
          <p className="text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!tokenData) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
      </div>
    );
  }

  if (resultado) {
    return (
      <div className="min-h-screen bg-slate-50 py-12 px-4" data-testid="kiosk-resultado">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg border border-slate-200 shadow-lg p-8">
            <div className="text-center mb-8">
              {resultado.classificacao === 'baixo' && (
                <CheckCircle2 className="h-20 w-20 text-green-500 mx-auto mb-4" />
              )}
              {resultado.classificacao === 'medio' && (
                <AlertTriangle className="h-20 w-20 text-yellow-500 mx-auto mb-4" />
              )}
              {resultado.classificacao === 'alto' && (
                <AlertCircle className="h-20 w-20 text-red-500 mx-auto mb-4" />
              )}
              <h2 className="text-4xl font-bold text-slate-900 mb-4">Obrigado!</h2>
              <p className="text-xl text-slate-600">Sua avaliação foi registrada com sucesso.</p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
              <p className="text-center text-blue-900">
                ✓ Sua resposta foi registrada de forma 100% anônima.<br />
                Nenhuma informação pessoal foi coletada.
              </p>
            </div>

            <Button
              onClick={handleNovaResposta}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-6 text-xl"
              data-testid="nova-resposta-btn"
            >
              <RefreshCw className="h-6 w-6 mr-3" />
              Nova Resposta
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4" data-testid="kiosk-form">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg border border-slate-200 shadow-lg p-8 mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-3">Avaliação NR-1 Psicossocial</h1>
          <p className="text-xl text-slate-600 mb-4">{tokenData.empresa.name}</p>
          
          {tokenData.setor && (
            <p className="text-lg text-slate-500">Setor: <strong>{tokenData.setor}</strong></p>
          )}
          {tokenData.turno && (
            <p className="text-lg text-slate-500">Turno: <strong>{tokenData.turno}</strong></p>
          )}
          
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-6">
            <p className="text-green-900 font-semibold">
              🔒 Esta avaliação é 100% ANÔNIMA
            </p>
            <p className="text-green-800 text-sm mt-1">
              Não coletamos seu nome, e-mail, CPF ou qualquer informação pessoal.<br />
              Responda com sinceridade.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} data-testid="kiosk-avaliacao-form">
          <div className="space-y-6">
            {PERGUNTAS.map((pergunta, index) => (
              <div key={index} className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm" data-testid={`pergunta-${index}`}>
                <h3 className="font-semibold text-slate-900 mb-4 text-lg">
                  {index + 1}. {pergunta}
                </h3>
                <RadioGroup
                  value={respostas[index]?.toString()}
                  onValueChange={(value) => handleResposta(index, value)}
                  className="space-y-3"
                >
                  <div className="flex items-center space-x-3 p-3 rounded hover:bg-slate-50 cursor-pointer">
                    <RadioGroupItem value="0" id={`q${index}-0`} data-testid={`pergunta-${index}-opcao-0`} />
                    <Label htmlFor={`q${index}-0`} className="cursor-pointer text-base">0 - Nunca / Muito baixo</Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 rounded hover:bg-slate-50 cursor-pointer">
                    <RadioGroupItem value="1" id={`q${index}-1`} data-testid={`pergunta-${index}-opcao-1`} />
                    <Label htmlFor={`q${index}-1`} className="cursor-pointer text-base">1 - Raramente / Baixo</Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 rounded hover:bg-slate-50 cursor-pointer">
                    <RadioGroupItem value="2" id={`q${index}-2`} data-testid={`pergunta-${index}-opcao-2`} />
                    <Label htmlFor={`q${index}-2`} className="cursor-pointer text-base">2 - Frequentemente / Médio</Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 rounded hover:bg-slate-50 cursor-pointer">
                    <RadioGroupItem value="3" id={`q${index}-3`} data-testid={`pergunta-${index}-opcao-3`} />
                    <Label htmlFor={`q${index}-3`} className="cursor-pointer text-base">3 - Sempre / Alto</Label>
                  </div>
                </RadioGroup>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center">
            <Button
              type="submit"
              disabled={loading || respostas.some(r => r === null)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-16 py-6 text-2xl"
              data-testid="submit-kiosk-btn"
            >
              {loading ? 'Enviando...' : 'Enviar Avaliação'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default KioskAvaliacao;

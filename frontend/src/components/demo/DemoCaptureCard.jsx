/**
 * Demo Capture Card
 * Card flutuante elegante para captação de leads durante demonstração
 */

import React, { useState } from 'react';
import { X, Send, Phone, Mail, Building2, Users, MapPin, Briefcase } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Estados brasileiros
const ESTADOS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

// Faixas de funcionários
const FAIXAS_FUNCIONARIOS = [
  { value: '1-10', label: '1 a 10 funcionários' },
  { value: '11-50', label: '11 a 50 funcionários' },
  { value: '51-100', label: '51 a 100 funcionários' },
  { value: '101-500', label: '101 a 500 funcionários' },
  { value: '501-1000', label: '501 a 1.000 funcionários' },
  { value: '1001+', label: 'Mais de 1.000 funcionários' }
];

export default function DemoCaptureCard({ onClose }) {
  const [formData, setFormData] = useState({
    nome: '',
    cargo: '',
    email: '',
    whatsapp: '',
    cidade: '',
    estado: '',
    num_funcionarios: ''
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const formatWhatsApp = (value) => {
    // Remove tudo que não for número
    const numbers = value.replace(/\D/g, '');
    // Formata como (XX) XXXXX-XXXX
    if (numbers.length <= 2) return numbers;
    if (numbers.length <= 7) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
    if (numbers.length <= 11) return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validação básica
    if (!formData.nome || !formData.email || !formData.whatsapp) {
      toast.error('Por favor, preencha os campos obrigatórios');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/demo/leads`, {
        ...formData,
        source: 'demo_capture_card',
        created_at: new Date().toISOString()
      });
      
      setSubmitted(true);
      toast.success('Dados enviados com sucesso! Em breve entraremos em contato.');
      
      // Fechar após 3 segundos
      setTimeout(() => {
        onClose();
      }, 3000);
      
    } catch (error) {
      console.error('Erro ao enviar lead:', error);
      toast.error('Erro ao enviar dados. Por favor, tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div 
        className="fixed bottom-6 right-6 z-50 w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in slide-in-from-right-5 duration-300"
        data-testid="demo-capture-card-success"
      >
        <div className="bg-gradient-to-r from-teal-600 to-teal-700 p-6 text-white text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-white/20 rounded-full flex items-center justify-center">
            <Send className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-bold mb-2">Obrigado!</h3>
          <p className="text-teal-100">
            Recebemos seus dados. Um de nossos especialistas entrará em contato em breve.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="fixed bottom-6 right-6 z-50 w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in slide-in-from-right-5 duration-300"
      data-testid="demo-capture-card"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-600 to-teal-700 px-5 py-4 text-white relative">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1 hover:bg-white/20 rounded-full transition-colors"
          data-testid="close-capture-card"
        >
          <X className="h-5 w-5" />
        </button>
        <h3 className="text-lg font-bold pr-8">
          Quer falar com um especialista?
        </h3>
        <p className="text-sm text-teal-100 mt-1">
          Cadastre sua empresa e entraremos em contato
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
        {/* Nome */}
        <div className="space-y-1.5">
          <Label htmlFor="nome" className="text-sm font-medium text-slate-700 flex items-center gap-2">
            <Users className="h-4 w-4 text-slate-400" />
            Nome completo *
          </Label>
          <Input
            id="nome"
            value={formData.nome}
            onChange={(e) => handleChange('nome', e.target.value)}
            placeholder="Seu nome"
            className="h-10"
            required
          />
        </div>

        {/* Cargo */}
        <div className="space-y-1.5">
          <Label htmlFor="cargo" className="text-sm font-medium text-slate-700 flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-slate-400" />
            Cargo
          </Label>
          <Input
            id="cargo"
            value={formData.cargo}
            onChange={(e) => handleChange('cargo', e.target.value)}
            placeholder="Ex: Diretor de RH"
            className="h-10"
          />
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-sm font-medium text-slate-700 flex items-center gap-2">
            <Mail className="h-4 w-4 text-slate-400" />
            E-mail corporativo *
          </Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            placeholder="seu@empresa.com.br"
            className="h-10"
            required
          />
        </div>

        {/* WhatsApp */}
        <div className="space-y-1.5">
          <Label htmlFor="whatsapp" className="text-sm font-medium text-slate-700 flex items-center gap-2">
            <Phone className="h-4 w-4 text-slate-400" />
            WhatsApp *
          </Label>
          <Input
            id="whatsapp"
            value={formData.whatsapp}
            onChange={(e) => handleChange('whatsapp', formatWhatsApp(e.target.value))}
            placeholder="(11) 99999-9999"
            className="h-10"
            maxLength={16}
            required
          />
        </div>

        {/* Cidade e Estado */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="cidade" className="text-sm font-medium text-slate-700 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-slate-400" />
              Cidade
            </Label>
            <Input
              id="cidade"
              value={formData.cidade}
              onChange={(e) => handleChange('cidade', e.target.value)}
              placeholder="Sua cidade"
              className="h-10"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium text-slate-700">Estado</Label>
            <Select value={formData.estado} onValueChange={(v) => handleChange('estado', v)}>
              <SelectTrigger className="h-10">
                <SelectValue placeholder="UF" />
              </SelectTrigger>
              <SelectContent>
                {ESTADOS.map(estado => (
                  <SelectItem key={estado} value={estado}>{estado}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Número de Funcionários */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-slate-700 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-slate-400" />
            Número de funcionários
          </Label>
          <Select value={formData.num_funcionarios} onValueChange={(v) => handleChange('num_funcionarios', v)}>
            <SelectTrigger className="h-10">
              <SelectValue placeholder="Selecione..." />
            </SelectTrigger>
            <SelectContent>
              {FAIXAS_FUNCIONARIOS.map(faixa => (
                <SelectItem key={faixa.value} value={faixa.value}>{faixa.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Submit Button */}
        <Button 
          type="submit" 
          className="w-full h-11 bg-teal-600 hover:bg-teal-700 text-white font-medium"
          disabled={loading}
          data-testid="submit-capture-form"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Enviando...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Send className="h-4 w-4" />
              Enviar
            </span>
          )}
        </Button>

        <p className="text-xs text-slate-400 text-center">
          * Campos obrigatórios
        </p>
      </form>
    </div>
  );
}

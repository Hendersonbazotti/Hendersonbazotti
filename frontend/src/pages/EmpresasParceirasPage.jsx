import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import { 
  Building2, MapPin, Phone, Mail, Globe, ChevronDown, ChevronRight, 
  Users, Search, Handshake, ArrowRight, Filter
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Lista completa de estados brasileiros
const ESTADOS_BRASIL = [
  { sigla: 'AC', nome: 'Acre' },
  { sigla: 'AL', nome: 'Alagoas' },
  { sigla: 'AP', nome: 'Amapá' },
  { sigla: 'AM', nome: 'Amazonas' },
  { sigla: 'BA', nome: 'Bahia' },
  { sigla: 'CE', nome: 'Ceará' },
  { sigla: 'DF', nome: 'Distrito Federal' },
  { sigla: 'ES', nome: 'Espírito Santo' },
  { sigla: 'GO', nome: 'Goiás' },
  { sigla: 'MA', nome: 'Maranhão' },
  { sigla: 'MT', nome: 'Mato Grosso' },
  { sigla: 'MS', nome: 'Mato Grosso do Sul' },
  { sigla: 'MG', nome: 'Minas Gerais' },
  { sigla: 'PA', nome: 'Pará' },
  { sigla: 'PB', nome: 'Paraíba' },
  { sigla: 'PR', nome: 'Paraná' },
  { sigla: 'PE', nome: 'Pernambuco' },
  { sigla: 'PI', nome: 'Piauí' },
  { sigla: 'RJ', nome: 'Rio de Janeiro' },
  { sigla: 'RN', nome: 'Rio Grande do Norte' },
  { sigla: 'RS', nome: 'Rio Grande do Sul' },
  { sigla: 'RO', nome: 'Rondônia' },
  { sigla: 'RR', nome: 'Roraima' },
  { sigla: 'SC', nome: 'Santa Catarina' },
  { sigla: 'SP', nome: 'São Paulo' },
  { sigla: 'SE', nome: 'Sergipe' },
  { sigla: 'TO', nome: 'Tocantins' },
];

function EmpresasParceirasPage() {
  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedStates, setExpandedStates] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEstado, setSelectedEstado] = useState('todos');

  useEffect(() => {
    fetchParceiros();
  }, []);

  const fetchParceiros = async () => {
    try {
      const res = await axios.get(`${API}/empresas-parceiras/public/list`);
      setDados(res.data);
      // Auto-expandir primeiro estado se houver poucos
      if (res.data.estados?.length <= 3) {
        const initialExpanded = {};
        res.data.estados.forEach(e => {
          initialExpanded[e.estado] = true;
        });
        setExpandedStates(initialExpanded);
      }
    } catch (error) {
      console.error('Erro ao buscar parceiros:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleState = (estado) => {
    setExpandedStates(prev => ({
      ...prev,
      [estado]: !prev[estado]
    }));
  };

  // Filtrar por busca e estado selecionado
  const filteredEstados = dados?.estados?.map(estado => {
    // Filtrar por estado selecionado
    if (selectedEstado !== 'todos' && estado.estado !== selectedEstado) {
      return null;
    }
    
    if (!searchTerm) return estado;
    
    const cidadesFiltradas = estado.cidades.filter(cidade => {
      const empresasFiltradas = cidade.empresas.filter(emp => 
        emp.nome_empresa?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.cidade?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.descricao_servicos?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      return empresasFiltradas.length > 0;
    }).map(cidade => ({
      ...cidade,
      empresas: cidade.empresas.filter(emp => 
        emp.nome_empresa?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.cidade?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.descricao_servicos?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }));
    
    return cidadesFiltradas.length > 0 ? { ...estado, cidades: cidadesFiltradas } : null;
  }).filter(Boolean) || [];

  // Auto-expandir quando um estado específico é selecionado
  useEffect(() => {
    if (selectedEstado !== 'todos') {
      setExpandedStates(prev => ({
        ...prev,
        [selectedEstado]: true
      }));
    }
  }, [selectedEstado]);

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="empresas-parceiras-page">
      <PublicNavbar />
      
      {/* Hero Section */}
      <section className="pt-24 pb-12 bg-gradient-to-b from-slate-800 to-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-teal-500/20 text-teal-400 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Handshake className="h-4 w-4" />
              Rede de Parceiros NR-1 SOCIAL
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Empresas Parceiras
            </h1>
            <p className="text-xl text-slate-300 max-w-2xl mx-auto mb-8">
              Encontre empresas especializadas em conformidade NR-1 e saúde ocupacional 
              perto de você. Todas as empresas listadas são parceiras certificadas.
            </p>
            
            {/* Botão Quero Ser Parceiro */}
            <Link to="/cadastro-parceiro">
              <Button 
                size="lg" 
                className="bg-teal-500 hover:bg-teal-600 text-white font-semibold px-8 py-6 text-lg"
                data-testid="quero-ser-parceiro-btn"
              >
                <Building2 className="h-5 w-5 mr-2" />
                Quero Ser Parceiro
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-8 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-3xl font-bold text-teal-400">{dados?.total || 0}</div>
              <div className="text-slate-400 text-sm">Empresas Parceiras</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-teal-400">{dados?.estados?.length || 0}</div>
              <div className="text-slate-400 text-sm">Estados Atendidos</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-teal-400">
                {dados?.estados?.reduce((acc, e) => acc + e.cidades.length, 0) || 0}
              </div>
              <div className="text-slate-400 text-sm">Cidades</div>
            </div>
          </div>
        </div>
      </section>

      {/* Search and State Filter */}
      <section className="py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Filtro por Estado */}
              <div className="sm:w-64">
                <Select value={selectedEstado} onValueChange={setSelectedEstado}>
                  <SelectTrigger 
                    className="bg-slate-800 border-slate-700 text-white"
                    data-testid="state-filter-select"
                  >
                    <Filter className="h-4 w-4 mr-2 text-slate-400" />
                    <SelectValue placeholder="Filtrar por estado" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700 max-h-[300px]">
                    <SelectItem value="todos" className="text-white hover:bg-slate-700">
                      Todos os Estados
                    </SelectItem>
                    {ESTADOS_BRASIL.map((estado) => (
                      <SelectItem 
                        key={estado.sigla} 
                        value={estado.sigla}
                        className="text-white hover:bg-slate-700"
                        data-testid={`state-option-${estado.sigla}`}
                      >
                        {estado.sigla} - {estado.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {/* Busca por texto */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                <Input
                  type="text"
                  placeholder="Buscar por cidade, empresa ou serviço..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                  data-testid="search-input"
                />
              </div>
            </div>
            
            {/* Indicador de filtro ativo */}
            {selectedEstado !== 'todos' && (
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="text-sm text-slate-400">
                  Filtrando por: <span className="text-teal-400 font-medium">
                    {ESTADOS_BRASIL.find(e => e.sigla === selectedEstado)?.nome || selectedEstado}
                  </span>
                </span>
                <button 
                  onClick={() => setSelectedEstado('todos')}
                  className="text-xs text-slate-500 hover:text-white underline"
                  data-testid="clear-state-filter"
                >
                  Limpar
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Lista de Parceiros por Estado */}
      <section className="py-8 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500 mx-auto"></div>
              <p className="text-slate-400 mt-4">Carregando parceiros...</p>
            </div>
          ) : filteredEstados.length === 0 ? (
            <div className="text-center py-12 bg-slate-800/50 rounded-xl">
              <Building2 className="h-16 w-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Nenhum parceiro encontrado</h3>
              <p className="text-slate-400 mb-6">
                {searchTerm 
                  ? 'Tente buscar com outros termos ou limpe a busca.'
                  : 'Ainda não temos parceiros cadastrados. Seja o primeiro!'}
              </p>
              <Link to="/cadastro-parceiro">
                <Button className="bg-teal-500 hover:bg-teal-600">
                  Cadastrar Minha Empresa
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredEstados.map((estado) => (
                <div 
                  key={estado.estado} 
                  className="bg-slate-800/50 rounded-xl overflow-hidden border border-slate-700"
                  data-testid={`estado-${estado.estado}`}
                >
                  {/* Header do Estado */}
                  <button
                    onClick={() => toggleState(estado.estado)}
                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-700/50 transition-colors"
                    data-testid={`toggle-${estado.estado}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="bg-teal-500/20 text-teal-400 font-bold text-lg px-3 py-1 rounded">
                        {estado.estado}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-left">{estado.nome_estado}</h3>
                        <p className="text-sm text-slate-400 text-left">
                          {estado.total_empresas} empresa{estado.total_empresas !== 1 ? 's' : ''} em {estado.cidades.length} cidade{estado.cidades.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                    {expandedStates[estado.estado] ? (
                      <ChevronDown className="h-6 w-6 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-6 w-6 text-slate-400" />
                    )}
                  </button>

                  {/* Cidades e Empresas */}
                  {expandedStates[estado.estado] && (
                    <div className="border-t border-slate-700 px-6 py-4 space-y-6">
                      {estado.cidades.map((cidade) => (
                        <div key={cidade.cidade}>
                          <h4 className="text-md font-semibold text-teal-400 flex items-center gap-2 mb-3">
                            <MapPin className="h-4 w-4" />
                            {cidade.cidade}
                          </h4>
                          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {cidade.empresas.map((empresa) => (
                              <div 
                                key={empresa.id}
                                className="bg-slate-900/50 rounded-lg p-4 border border-slate-700 hover:border-teal-500/50 transition-colors"
                                data-testid={`empresa-card-${empresa.id}`}
                              >
                                <h5 className="font-semibold text-white mb-1">{empresa.nome_empresa}</h5>
                                <p className="text-sm text-teal-400 mb-3">{empresa.descricao_servicos}</p>
                                
                                <div className="space-y-2 text-sm text-slate-400">
                                  {empresa.telefone && (
                                    <a href={`tel:${empresa.telefone}`} className="flex items-center gap-2 hover:text-white transition-colors">
                                      <Phone className="h-4 w-4" />
                                      {empresa.telefone}
                                    </a>
                                  )}
                                  {empresa.email && (
                                    <a href={`mailto:${empresa.email}`} className="flex items-center gap-2 hover:text-white transition-colors truncate">
                                      <Mail className="h-4 w-4 flex-shrink-0" />
                                      <span className="truncate">{empresa.email}</span>
                                    </a>
                                  )}
                                  {empresa.site && (
                                    <a href={empresa.site.startsWith('http') ? empresa.site : `https://${empresa.site}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-white transition-colors truncate">
                                      <Globe className="h-4 w-4 flex-shrink-0" />
                                      <span className="truncate">{empresa.site.replace(/^https?:\/\//, '')}</span>
                                    </a>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-16 bg-gradient-to-r from-teal-600 to-teal-500">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">Sua empresa oferece serviços de RH ou Saúde Ocupacional?</h2>
          <p className="text-lg text-teal-100 mb-6">
            Faça parte da rede de parceiros NR-1 SOCIAL e amplie sua visibilidade no mercado.
          </p>
          
          {/* Segmentos de Parceiros */}
          <div className="flex flex-wrap justify-center gap-3 mb-8">
            {[
              'Consultoria de SST',
              'Consultoria de RH',
              'Treinamento Corporativo',
              'Seguros Empresariais',
              'Medicina Ocupacional',
              'Engenheiros Segurança do Trabalho',
              'Profissionais Autônomos de Consultoria'
            ].map((segmento, index) => (
              <span 
                key={index}
                className="bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-full text-sm font-medium border border-white/30"
              >
                {segmento}
              </span>
            ))}
          </div>

          <Link to="/cadastro-parceiro">
            <Button size="lg" className="bg-white text-teal-600 hover:bg-slate-100 font-semibold px-8">
              Cadastrar Minha Empresa
              <ArrowRight className="h-5 w-5 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default EmpresasParceirasPage;

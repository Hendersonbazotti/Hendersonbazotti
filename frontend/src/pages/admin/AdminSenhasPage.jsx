import React, { useState, useEffect } from 'react';
import { Key, Copy, Building2, RefreshCw, Eye, EyeOff, Shield, Users, Scale, MessageSquare, UserCog, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';
import axios from 'axios';
import AdminSidebar from '@/components/AdminSidebar';

const API = process.env.REACT_APP_BACKEND_URL;

export default function AdminSenhasPage() {
  const [loading, setLoading] = useState(true);
  const [dados, setDados] = useState([]);
  const [piloto, setPiloto] = useState([]);
  const [mostrarSenhas, setMostrarSenhas] = useState({});

  useEffect(() => {
    fetchSenhas();
  }, []);

  const fetchSenhas = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/api/admin/senhas-empresas-ativas`);
      setDados(response.data.empresas || []);
      setPiloto(response.data.piloto || []);
    } catch (error) {
      console.error('Erro ao carregar senhas:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado para a área de transferência!');
  };

  const toggleSenha = (id) => {
    setMostrarSenhas(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const copyAll = () => {
    let text = "=== CREDENCIAIS NR-1 SOCIAL ===\n\n";
    
    text += "--- CREDENCIAIS PILOTO ---\n";
    piloto.forEach(u => {
      text += `  ${u.cargo}: ${u.email} / ${u.senha}\n`;
    });
    text += "\n";
    
    text += "--- EMPRESAS ATIVAS ---\n\n";
    dados.forEach(emp => {
      text += `${emp.nome.toUpperCase()}:\n`;
      emp.usuarios?.forEach(u => {
        text += `  ${u.cargo}: ${u.email} / ${u.senha}\n`;
      });
      text += "\n";
    });
    
    navigator.clipboard.writeText(text);
    toast.success('Todas as credenciais copiadas!');
  };

  return (
    <div className="min-h-screen bg-slate-950">
      <AdminSidebar />
      
      <main className="ml-64 p-8 overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3" data-testid="senhas-page-title">
              <Key className="w-7 h-7 text-amber-400" />
              Senhas e Credenciais
            </h1>
            <p className="text-slate-400 mt-1">
              Credenciais piloto e de empresas ativas
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={fetchSenhas} variant="outline" className="border-slate-700 text-slate-300">
              <RefreshCw className="w-4 h-4 mr-2" />
              Atualizar
            </Button>
            <Button onClick={copyAll} className="bg-amber-600 hover:bg-amber-700 text-white" data-testid="copy-all-btn">
              <Copy className="w-4 h-4 mr-2" />
              Copiar Todas
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-500 mx-auto"></div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Credenciais Piloto */}
            {piloto.length > 0 && (
              <Card className="bg-slate-800/50 border-amber-500/30" data-testid="pilot-credentials-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white flex items-center gap-3">
                    <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                      <Shield className="w-5 h-5 text-amber-400" />
                    </div>
                    <div>
                      <span>Credenciais Piloto</span>
                      <p className="text-sm text-amber-400/80 font-normal">
                        Acessos de todos os perfis da plataforma
                      </p>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-700">
                        <TableHead className="text-slate-400">Perfil</TableHead>
                        <TableHead className="text-slate-400">Nome</TableHead>
                        <TableHead className="text-slate-400">Email</TableHead>
                        <TableHead className="text-slate-400">Senha</TableHead>
                        <TableHead className="text-slate-400 w-20">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {piloto.map((user, uIdx) => {
                        const userId = `piloto-${uIdx}`;
                        return (
                          <TableRow key={uIdx} className="border-slate-700/50" data-testid={`pilot-row-${uIdx}`}>
                            <TableCell>
                              <span className="px-2 py-1 rounded-full text-xs font-medium bg-amber-500/20 text-amber-400">
                                {user.cargo}
                              </span>
                            </TableCell>
                            <TableCell className="text-slate-300">{user.nome}</TableCell>
                            <TableCell className="text-white font-mono text-sm">{user.email}</TableCell>
                            <TableCell>
                              <code className="bg-slate-900 px-2 py-1 rounded text-amber-400 font-mono text-sm">
                                {mostrarSenhas[userId] ? user.senha : '••••••••'}
                              </code>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Button 
                                  size="sm" 
                                  variant="ghost" 
                                  onClick={() => toggleSenha(userId)}
                                  className="text-slate-400 hover:text-white h-8 w-8 p-0"
                                  data-testid={`pilot-toggle-${uIdx}`}
                                >
                                  {mostrarSenhas[userId] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="ghost" 
                                  onClick={() => copyToClipboard(`${user.email} / ${user.senha}`)}
                                  className="text-slate-400 hover:text-amber-400 h-8 w-8 p-0"
                                  data-testid={`pilot-copy-${uIdx}`}
                                >
                                  <Copy className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            {/* Empresas Ativas */}
            {dados.length > 0 && (
              <h2 className="text-lg font-semibold text-slate-300 mt-4">Empresas Ativas</h2>
            )}
            {dados.map((empresa, idx) => (
              <Card key={idx} className="bg-slate-800/50 border-slate-700">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-teal-500/20 rounded-lg flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-teal-400" />
                      </div>
                      <div>
                        <span>{empresa.nome}</span>
                        <p className="text-sm text-slate-400 font-normal">
                          {empresa.total_colaboradores} colaboradores • {empresa.segmento || 'Empresa Cliente'}
                        </p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      empresa.status === 'ativo' ? 'bg-green-500/20 text-green-400' : 'bg-slate-500/20 text-slate-400'
                    }`}>
                      {empresa.status === 'ativo' ? 'Ativo' : empresa.status}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-700">
                        <TableHead className="text-slate-400">Cargo</TableHead>
                        <TableHead className="text-slate-400">Email</TableHead>
                        <TableHead className="text-slate-400">Senha</TableHead>
                        <TableHead className="text-slate-400 w-20">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {empresa.usuarios?.map((user, uIdx) => {
                        const userId = `${idx}-${uIdx}`;
                        return (
                          <TableRow key={uIdx} className="border-slate-700/50">
                            <TableCell className="text-slate-300">{user.cargo}</TableCell>
                            <TableCell className="text-white font-mono text-sm">{user.email}</TableCell>
                            <TableCell>
                              <code className="bg-slate-900 px-2 py-1 rounded text-teal-400 font-mono text-sm">
                                {mostrarSenhas[userId] ? user.senha : '••••••••'}
                              </code>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Button 
                                  size="sm" 
                                  variant="ghost" 
                                  onClick={() => toggleSenha(userId)}
                                  className="text-slate-400 hover:text-white h-8 w-8 p-0"
                                >
                                  {mostrarSenhas[userId] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="ghost" 
                                  onClick={() => copyToClipboard(`${user.email} / ${user.senha}`)}
                                  className="text-slate-400 hover:text-teal-400 h-8 w-8 p-0"
                                >
                                  <Copy className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

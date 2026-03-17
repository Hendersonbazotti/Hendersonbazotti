import React, { useState, useEffect } from 'react';
import { Key, Copy, Building2, RefreshCw, Eye, EyeOff } from 'lucide-react';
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
  const [mostrarSenhas, setMostrarSenhas] = useState({});

  useEffect(() => {
    fetchSenhas();
  }, []);

  const fetchSenhas = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/api/admin/senhas-empresas-ativas`);
      setDados(response.data.empresas || []);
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
    text += "ADMIN GERAL:\nadmin@nr1.social / Admin@2026\n\n";
    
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
    <div className="flex min-h-screen bg-slate-950">
      <AdminSidebar />
      
      <main className="flex-1 p-8 overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <Key className="w-7 h-7 text-amber-400" />
              Senhas das Empresas Ativas
            </h1>
            <p className="text-slate-400 mt-1">
              Credenciais de acesso para todas as empresas ativas
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={fetchSenhas} variant="outline" className="border-slate-700 text-slate-300">
              <RefreshCw className="w-4 h-4 mr-2" />
              Atualizar
            </Button>
            <Button onClick={copyAll} className="bg-amber-600 hover:bg-amber-700 text-white">
              <Copy className="w-4 h-4 mr-2" />
              Copiar Todas
            </Button>
          </div>
        </div>

        {/* Admin Geral */}
        <Card className="bg-gradient-to-r from-amber-900/30 to-orange-900/30 border-amber-500/30 mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-amber-400 text-lg flex items-center gap-2">
              <Key className="w-5 h-5" />
              Administrador Geral
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between bg-slate-900/50 rounded-lg p-4">
              <div>
                <p className="text-white font-medium">admin@nr1.social</p>
                <p className="text-slate-400 text-sm">Acesso total à plataforma</p>
              </div>
              <div className="flex items-center gap-2">
                <code className="bg-slate-800 px-3 py-1 rounded text-amber-400 font-mono">
                  Admin@2026
                </code>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={() => copyToClipboard('admin@nr1.social / Admin@2026')}
                  className="text-amber-400 hover:text-amber-300"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lista de Empresas */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-500 mx-auto"></div>
          </div>
        ) : (
          <div className="space-y-4">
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

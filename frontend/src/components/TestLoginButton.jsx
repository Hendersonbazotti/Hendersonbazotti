import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Key, X } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";

const TEST_PASSWORD = "Morilio2025";

export default function TestLoginButton() {
  const [showModal, setShowModal] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password === TEST_PASSWORD) {
      setError('');
      setShowModal(false);
      setPassword('');
      navigate('/test-credentials');
    } else {
      setError('Senha incorreta');
    }
  };

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="text-slate-500 hover:text-teal-400 text-sm transition-colors flex items-center gap-1"
      >
        <Key className="h-3 w-3" />
        Login Teste
      </button>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="bg-slate-800 border-slate-700 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Key className="h-5 w-5 text-teal-400" />
              Acesso às Credenciais de Teste
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Digite a senha para acessar as contas de teste da plataforma.
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div>
              <Input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="Digite a senha..."
                className="bg-slate-700 border-slate-600 text-white"
                autoFocus
              />
              {error && (
                <p className="text-red-400 text-sm mt-2">{error}</p>
              )}
            </div>
            
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowModal(false);
                  setPassword('');
                  setError('');
                }}
                className="border-slate-600"
              >
                Cancelar
              </Button>
              <Button type="submit" className="bg-teal-600 hover:bg-teal-700">
                Acessar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

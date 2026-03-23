import React from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';

function DemoInterativoButton() {
  return (
    <Link
      to="/credenciais-teste"
      className="inline-flex items-center gap-2 bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-2xl shadow-lg border border-gray-200 transition-all duration-200 text-sm"
      data-testid="demo-interativo-btn"
    >
      <Play className="w-4 h-4 fill-teal-500 text-teal-500" />
      <div className="flex flex-col items-start">
        <span className="font-medium">Demonstração Interativa</span>
        <span className="text-xs text-gray-500">tour virtual</span>
      </div>
    </Link>
  );
}

export default DemoInterativoButton;

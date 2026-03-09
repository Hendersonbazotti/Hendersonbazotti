import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Heart, Phone, FileText, Award, Camera, 
  MessageSquare, Lightbulb, AlertTriangle, User,
  Calendar, CheckSquare, Users
} from 'lucide-react';

const QUICK_ACTIONS = [
  { 
    icon: Heart, 
    label: 'Telemedicina', 
    description: 'Consultas 24h',
    color: 'bg-rose-500', 
    hoverColor: 'hover:bg-rose-600',
    path: '/portal-colaborador/telemedicina',
    external: false
  },
  { 
    icon: User, 
    label: 'Meu Cadastro', 
    description: 'Dados pessoais',
    color: 'bg-blue-500', 
    hoverColor: 'hover:bg-blue-600',
    path: '/portal-colaborador/meu-cadastro',
    external: false
  },
  { 
    icon: Award, 
    label: 'Certificados', 
    description: 'Treinamentos',
    color: 'bg-purple-500', 
    hoverColor: 'hover:bg-purple-600',
    path: '/portal-colaborador/certificados',
    external: false
  },
  { 
    icon: FileText, 
    label: 'Documentos', 
    description: 'Holerites e docs',
    color: 'bg-amber-500', 
    hoverColor: 'hover:bg-amber-600',
    path: '/portal-colaborador/documentos',
    external: false
  },
  { 
    icon: Camera, 
    label: 'Galeria', 
    description: 'Fotos e eventos',
    color: 'bg-cyan-500', 
    hoverColor: 'hover:bg-cyan-600',
    path: '/portal-colaborador/galeria',
    external: false
  },
  { 
    icon: Users, 
    label: 'Familiares', 
    description: 'Cadastro família',
    color: 'bg-pink-500', 
    hoverColor: 'hover:bg-pink-600',
    action: 'familiares',
    external: false
  },
];

export default function PortalQuickActions({ onAction }) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-3" data-testid="quick-actions">
      {QUICK_ACTIONS.map((action, index) => {
        const Component = action.path ? Link : 'button';
        const props = action.path 
          ? { to: action.path } 
          : { onClick: () => onAction?.(action.action) };
        
        return (
          <Component
            key={index}
            {...props}
            className="flex flex-col items-center p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-200 border border-slate-100 group"
            data-testid={`quick-action-${action.label.toLowerCase().replace(/\s/g, '-')}`}
          >
            <div className={`w-12 h-12 ${action.color} ${action.hoverColor} rounded-xl flex items-center justify-center mb-2 transition-colors group-hover:scale-105 transform`}>
              <action.icon className="w-6 h-6 text-white" />
            </div>
            <span className="text-sm font-medium text-slate-800 text-center">{action.label}</span>
            <span className="text-xs text-slate-500 text-center hidden sm:block">{action.description}</span>
          </Component>
        );
      })}
    </div>
  );
}

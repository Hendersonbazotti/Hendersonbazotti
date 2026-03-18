import React from 'react';
import { Bell, FileText, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Badge de notificação animado com pulse quando há novas notificações
 */
export function NotificationBadge({ 
  count = 0, 
  showZero = false, 
  animate = true,
  size = 'default',
  className 
}) {
  if (count === 0 && !showZero) return null;

  const sizeClasses = {
    small: 'w-4 h-4 text-[10px]',
    default: 'w-5 h-5 text-xs',
    large: 'w-6 h-6 text-sm'
  };

  return (
    <span 
      className={cn(
        "absolute -top-1 -right-1 bg-red-500 text-white rounded-full flex items-center justify-center font-bold",
        sizeClasses[size],
        animate && count > 0 && "animate-pulse",
        className
      )}
    >
      {count > 99 ? '99+' : count > 9 ? '9+' : count}
    </span>
  );
}

/**
 * Card de notificação para lista
 */
export function NotificationCard({ 
  type = 'info', 
  title, 
  message, 
  time, 
  isNew = false,
  onClick 
}) {
  const typeConfig = {
    documento: { icon: FileText, color: 'text-amber-500', bg: 'bg-amber-50' },
    alerta: { icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-50' },
    info: { icon: Info, color: 'text-blue-500', bg: 'bg-blue-50' },
    default: { icon: Bell, color: 'text-slate-500', bg: 'bg-slate-50' }
  };

  const config = typeConfig[type] || typeConfig.default;
  const Icon = config.icon;

  return (
    <div 
      onClick={onClick}
      className={cn(
        "p-3 rounded-lg border cursor-pointer transition-all hover:shadow-md",
        isNew ? "border-amber-200 bg-amber-50/50" : "border-slate-200 bg-white",
        onClick && "hover:border-teal-300"
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn("p-2 rounded-full", config.bg)}>
          <Icon className={cn("w-4 h-4", config.color)} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-medium text-slate-900 text-sm truncate">{title}</h4>
            {isNew && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold text-white bg-red-500 rounded">
                NOVO
              </span>
            )}
          </div>
          {message && (
            <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{message}</p>
          )}
          {time && (
            <p className="text-[10px] text-slate-400 mt-1">{time}</p>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Banner flutuante de notificação de novo documento
 */
export function NewDocumentBanner({ count, onView, onDismiss }) {
  if (count === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-5 duration-300">
      <div className="bg-gradient-to-r from-teal-600 to-teal-700 text-white rounded-xl shadow-2xl p-4 max-w-sm">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-white/20 rounded-lg">
            <FileText className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h4 className="font-bold text-lg">
              {count} documento{count > 1 ? 's' : ''} novo{count > 1 ? 's' : ''}!
            </h4>
            <p className="text-teal-100 text-sm mt-1">
              Você tem documento{count > 1 ? 's' : ''} pendente{count > 1 ? 's' : ''} de assinatura.
            </p>
            <div className="flex gap-2 mt-3">
              <button
                onClick={onView}
                className="px-4 py-2 bg-white text-teal-700 font-medium rounded-lg text-sm hover:bg-teal-50 transition-colors"
              >
                Ver agora
              </button>
              <button
                onClick={onDismiss}
                className="px-4 py-2 text-teal-100 font-medium rounded-lg text-sm hover:bg-white/10 transition-colors"
              >
                Depois
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default NotificationBadge;

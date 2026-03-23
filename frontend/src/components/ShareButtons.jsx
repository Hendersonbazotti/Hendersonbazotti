import React from 'react';
import { Facebook, Instagram, MessageCircle, Share2, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

/**
 * Componente de botões de compartilhamento para redes sociais
 * 
 * Props:
 * - url: URL do conteúdo a ser compartilhado
 * - title: Título do conteúdo
 * - description: Descrição opcional
 * - imageUrl: URL da imagem (para Open Graph)
 * - variant: 'buttons' | 'dropdown' | 'icons'
 * - size: 'sm' | 'md' | 'lg'
 */
export default function ShareButtons({ 
  url, 
  title, 
  description = '', 
  imageUrl = '',
  variant = 'dropdown',
  size = 'sm',
  className = ''
}) {
  const [copied, setCopied] = React.useState(false);

  // Garantir que a URL seja completa
  const fullUrl = url?.startsWith('http') ? url : `${window.location.origin}${url}`;
  const encodedUrl = encodeURIComponent(fullUrl);
  const encodedTitle = encodeURIComponent(title || '');
  const encodedDescription = encodeURIComponent(description || '');
  
  // URLs de compartilhamento
  const shareUrls = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedTitle}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`,
    // Instagram não tem API de compartilhamento direto via web, então abrimos o perfil ou copiamos
    instagram: null,
  };

  const handleShare = (platform) => {
    if (platform === 'instagram') {
      // Instagram não permite compartilhamento direto - copiar link
      handleCopy();
      toast.info('Link copiado! Cole no Instagram para compartilhar.');
      return;
    }
    
    const shareUrl = shareUrls[platform];
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${title}\n${fullUrl}`);
      setCopied(true);
      toast.success('Link copiado!');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Não foi possível copiar o link');
    }
  };

  // Tentar usar a Web Share API nativa (mobile)
  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: title,
          text: description || title,
          url: fullUrl,
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Erro ao compartilhar:', err);
        }
      }
    } else {
      handleCopy();
    }
  };

  // Botão de tamanho baseado na prop size
  const buttonSize = size === 'lg' ? 'default' : size === 'md' ? 'sm' : 'sm';
  const iconSize = size === 'lg' ? 'w-5 h-5' : size === 'md' ? 'w-4 h-4' : 'w-4 h-4';

  // Variante: Dropdown (padrão)
  if (variant === 'dropdown') {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="outline" 
            size={buttonSize}
            className={`gap-2 ${className}`}
            data-testid="share-dropdown-trigger"
          >
            <Share2 className={iconSize} />
            <span className="hidden sm:inline">Compartilhar</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem 
            onClick={() => handleShare('facebook')}
            className="cursor-pointer"
            data-testid="share-facebook"
          >
            <Facebook className="w-4 h-4 mr-2 text-blue-600" />
            Facebook
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={() => handleShare('whatsapp')}
            className="cursor-pointer"
            data-testid="share-whatsapp"
          >
            <MessageCircle className="w-4 h-4 mr-2 text-green-600" />
            WhatsApp
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={() => handleShare('instagram')}
            className="cursor-pointer"
            data-testid="share-instagram"
          >
            <Instagram className="w-4 h-4 mr-2 text-pink-600" />
            Instagram
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={handleCopy}
            className="cursor-pointer"
            data-testid="share-copy"
          >
            {copied ? (
              <Check className="w-4 h-4 mr-2 text-green-600" />
            ) : (
              <Copy className="w-4 h-4 mr-2 text-slate-600" />
            )}
            {copied ? 'Copiado!' : 'Copiar link'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  // Variante: Botões separados
  if (variant === 'buttons') {
    return (
      <div className={`flex gap-2 ${className}`} data-testid="share-buttons">
        <Button 
          variant="outline" 
          size={buttonSize}
          onClick={() => handleShare('facebook')}
          className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
          data-testid="share-facebook-btn"
        >
          <Facebook className={iconSize} />
        </Button>
        <Button 
          variant="outline" 
          size={buttonSize}
          onClick={() => handleShare('whatsapp')}
          className="text-green-600 hover:text-green-700 hover:bg-green-50"
          data-testid="share-whatsapp-btn"
        >
          <MessageCircle className={iconSize} />
        </Button>
        <Button 
          variant="outline" 
          size={buttonSize}
          onClick={() => handleShare('instagram')}
          className="text-pink-600 hover:text-pink-700 hover:bg-pink-50"
          data-testid="share-instagram-btn"
        >
          <Instagram className={iconSize} />
        </Button>
        <Button 
          variant="outline" 
          size={buttonSize}
          onClick={handleCopy}
          className="text-slate-600 hover:text-slate-700"
          data-testid="share-copy-btn"
        >
          {copied ? <Check className={iconSize} /> : <Copy className={iconSize} />}
        </Button>
      </div>
    );
  }

  // Variante: Ícones inline (compacto)
  if (variant === 'icons') {
    return (
      <div className={`flex items-center gap-1 ${className}`} data-testid="share-icons">
        <button 
          onClick={() => handleShare('facebook')}
          className="p-1.5 rounded-full hover:bg-blue-50 text-blue-600 transition-colors"
          title="Compartilhar no Facebook"
          data-testid="share-facebook-icon"
        >
          <Facebook className={iconSize} />
        </button>
        <button 
          onClick={() => handleShare('whatsapp')}
          className="p-1.5 rounded-full hover:bg-green-50 text-green-600 transition-colors"
          title="Compartilhar no WhatsApp"
          data-testid="share-whatsapp-icon"
        >
          <MessageCircle className={iconSize} />
        </button>
        <button 
          onClick={() => handleShare('instagram')}
          className="p-1.5 rounded-full hover:bg-pink-50 text-pink-600 transition-colors"
          title="Compartilhar no Instagram"
          data-testid="share-instagram-icon"
        >
          <Instagram className={iconSize} />
        </button>
        <button 
          onClick={handleNativeShare}
          className="p-1.5 rounded-full hover:bg-slate-100 text-slate-600 transition-colors"
          title="Mais opções de compartilhamento"
          data-testid="share-more-icon"
        >
          <Share2 className={iconSize} />
        </button>
      </div>
    );
  }

  return null;
}

/**
 * Botão de compartilhamento simplificado para uso rápido
 */
export function ShareButton({ url, title, className = '' }) {
  const handleNativeShare = async () => {
    const fullUrl = url?.startsWith('http') ? url : `${window.location.origin}${url}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: title,
          url: fullUrl,
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          // Fallback para copiar
          try {
            await navigator.clipboard.writeText(fullUrl);
            toast.success('Link copiado!');
          } catch {
            toast.error('Não foi possível compartilhar');
          }
        }
      }
    } else {
      // Fallback para copiar
      try {
        await navigator.clipboard.writeText(`${title}\n${fullUrl}`);
        toast.success('Link copiado!');
      } catch {
        toast.error('Não foi possível copiar o link');
      }
    }
  };

  return (
    <Button 
      variant="ghost" 
      size="sm" 
      onClick={handleNativeShare}
      className={className}
      data-testid="share-button-simple"
    >
      <Share2 className="w-4 h-4" />
    </Button>
  );
}

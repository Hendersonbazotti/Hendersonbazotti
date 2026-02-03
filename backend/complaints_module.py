# Canal de Denúncias Module
# Implements anonymous/identified complaints with protocol tracking

from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone, timedelta
from enum import Enum
import secrets
import string
import hashlib
from cryptography.fernet import Fernet
import os
import base64

# ============== ENUMS ==============

class ComplaintCategory(str, Enum):
    ASSEDIO_MORAL = "assedio_moral"
    ASSEDIO_SEXUAL = "assedio_sexual"
    DISCRIMINACAO = "discriminacao"
    CONFLITO_GRAVE = "conflito_grave"
    CONDUTA_ANTIETICA = "conduta_antietica"
    SEGURANCA_AMEACAS = "seguranca_ameacas"
    OUTROS = "outros"

    @classmethod
    def get_label(cls, value):
        labels = {
            "assedio_moral": "Assédio moral",
            "assedio_sexual": "Assédio sexual",
            "discriminacao": "Discriminação",
            "conflito_grave": "Conflito grave / risco psicossocial",
            "conduta_antietica": "Conduta antiética / fraude",
            "seguranca_ameacas": "Segurança / ameaças",
            "outros": "Outros"
        }
        return labels.get(value, value)

class ComplaintUrgency(str, Enum):
    BAIXA = "baixa"
    MEDIA = "media"
    ALTA = "alta"

class ComplaintStatus(str, Enum):
    RECEBIDA = "recebida"
    EM_ANALISE = "em_analise"
    EM_APURACAO = "em_apuracao"
    CONCLUIDA = "concluida"

class ComplaintType(str, Enum):
    ANONIMO = "anonimo"
    IDENTIFICADO = "identificado"

class ContactPreference(str, Enum):
    EMAIL = "email"
    TELEFONE = "telefone"
    NAO_CONTATAR = "nao_contatar"

class AuditAction(str, Enum):
    VISUALIZOU = "visualizou"
    MUDOU_STATUS = "mudou_status"
    ADICIONOU_NOTA = "adicionou_nota"
    ENVIOU_RESPOSTA = "enviou_resposta"
    BAIXOU_ANEXO = "baixou_anexo"

# ============== ENCRYPTION ==============

# Flag to enable/disable encryption (disabled by default for development)
ENCRYPTION_ENABLED = os.environ.get('COMPLAINT_ENCRYPTION_KEY') is not None

def get_encryption_key():
    """Get encryption key for sensitive data"""
    key = os.environ.get('COMPLAINT_ENCRYPTION_KEY')
    if not key:
        return None
    return key.encode() if isinstance(key, str) else key

def encrypt_sensitive_data(data: str) -> str:
    """Encrypt sensitive complaint data (if encryption is enabled)"""
    if not data:
        return data
    if not ENCRYPTION_ENABLED:
        # In development mode, store data as-is
        return data
    try:
        key = get_encryption_key()
        if not key:
            return data
        # Ensure key is valid Fernet key (32 url-safe base64-encoded bytes)
        if len(key) != 44:
            key = base64.urlsafe_b64encode(hashlib.sha256(key).digest())
        f = Fernet(key)
        return f.encrypt(data.encode()).decode()
    except Exception:
        # If encryption fails, return original (for development)
        return data

def decrypt_sensitive_data(encrypted_data: str) -> str:
    """Decrypt sensitive complaint data"""
    if not encrypted_data:
        return encrypted_data
    if not ENCRYPTION_ENABLED:
        # In development mode, data is not encrypted
        return encrypted_data
    try:
        key = get_encryption_key()
        if not key:
            return encrypted_data
        if len(key) != 44:
            key = base64.urlsafe_b64encode(hashlib.sha256(key).digest())
        f = Fernet(key)
        return f.decrypt(encrypted_data.encode()).decode()
    except Exception:
        # If decryption fails, return as-is (might be unencrypted data)
        return encrypted_data

# ============== PROTOCOL GENERATION ==============

def generate_protocol(year: int, sequence: int) -> str:
    """Generate protocol in format DL-YYYY-######"""
    return f"DL-{year}-{sequence:06d}"

def generate_tracking_password(length: int = 10) -> str:
    """Generate tracking password without ambiguous characters"""
    # Exclude ambiguous characters: 0, O, l, 1, I
    alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    return ''.join(secrets.choice(alphabet) for _ in range(length))

def hash_tracking_password(password: str) -> str:
    """Hash the tracking password for storage"""
    return hashlib.sha256(password.encode()).hexdigest()

def verify_tracking_password(password: str, hashed: str) -> bool:
    """Verify tracking password against hash"""
    return hash_tracking_password(password) == hashed

# ============== PYDANTIC MODELS ==============

class ComplaintAttachment(BaseModel):
    id: str = Field(default_factory=lambda: secrets.token_hex(16))
    filename: str
    original_filename: str
    content_type: str
    size: int
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ComplaintMessage(BaseModel):
    id: str = Field(default_factory=lambda: secrets.token_hex(16))
    sender_type: str  # "denunciante" or "ouvidoria"
    content: str
    attachments: List[ComplaintAttachment] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_internal: bool = False  # True = nota interna (só ouvidoria vê)

class ComplaintAuditEntry(BaseModel):
    id: str = Field(default_factory=lambda: secrets.token_hex(16))
    action: AuditAction
    user_id: Optional[str] = None
    user_email: Optional[str] = None
    details: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ============== CREATE/UPDATE MODELS ==============

class ComplaintCreate(BaseModel):
    complaint_type: ComplaintType
    category: ComplaintCategory
    sector: str
    description: str  # Min 120 chars recommended
    incident_date: Optional[datetime] = None
    incident_date_unknown: bool = False
    urgency: ComplaintUrgency
    involved_parties: Optional[str] = None
    declaration_accepted: bool = True
    
    # Only for identified complaints
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    contact_preference: Optional[ContactPreference] = None
    
    # CAPTCHA token (for anonymous)
    captcha_token: Optional[str] = None

class ComplaintStatusUpdate(BaseModel):
    status: ComplaintStatus
    note: Optional[str] = None

class ComplaintMessageCreate(BaseModel):
    content: str
    is_internal: bool = False  # Notas internas só para ouvidoria

class ComplaintSupplementCreate(BaseModel):
    """For denunciante to add more info"""
    content: str

# ============== RESPONSE MODELS ==============

class ComplaintCreatedResponse(BaseModel):
    success: bool
    protocol: str
    tracking_password: str
    message: str

class ComplaintTrackingResponse(BaseModel):
    protocol: str
    status: ComplaintStatus
    status_label: str
    category: ComplaintCategory
    category_label: str
    urgency: ComplaintUrgency
    created_at: datetime
    messages: List[Dict[str, Any]]  # Only non-internal messages
    can_add_supplement: bool = True

class ComplaintDetailResponse(BaseModel):
    """Full detail for Ouvidoria"""
    id: str
    protocol: str
    tenant_id: str
    complaint_type: ComplaintType
    category: ComplaintCategory
    category_label: str
    sector: str
    description: str  # Decrypted
    incident_date: Optional[datetime]
    incident_date_unknown: bool
    urgency: ComplaintUrgency
    involved_parties: Optional[str]
    status: ComplaintStatus
    
    # Identified only
    name: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    contact_preference: Optional[ContactPreference]
    
    attachments: List[ComplaintAttachment]
    messages: List[ComplaintMessage]  # All messages including internal
    audit_log: List[ComplaintAuditEntry]
    
    created_at: datetime
    updated_at: datetime

class ComplaintListItem(BaseModel):
    """For list view in dashboard"""
    id: str
    protocol: str
    complaint_type: ComplaintType
    category: ComplaintCategory
    category_label: str
    sector: str
    urgency: ComplaintUrgency
    status: ComplaintStatus
    created_at: datetime
    has_unread_supplements: bool = False

class OuvidoriaStats(BaseModel):
    total: int
    by_status: Dict[str, int]
    by_category: Dict[str, int]
    by_urgency: Dict[str, int]
    recent_count: int  # Last 7 days

# ============== RATE LIMITING ==============

class RateLimitTracker:
    """Simple in-memory rate limit tracker"""
    _requests: Dict[str, List[datetime]] = {}
    MAX_REQUESTS = 3  # per window
    WINDOW_MINUTES = 60
    
    @classmethod
    def check_rate_limit(cls, identifier: str) -> bool:
        """Check if identifier is rate limited. Returns True if allowed."""
        now = datetime.now(timezone.utc)
        window_start = now - timedelta(minutes=cls.WINDOW_MINUTES)
        
        if identifier not in cls._requests:
            cls._requests[identifier] = []
        
        # Clean old entries
        cls._requests[identifier] = [
            t for t in cls._requests[identifier] 
            if t > window_start
        ]
        
        if len(cls._requests[identifier]) >= cls.MAX_REQUESTS:
            return False
        
        cls._requests[identifier].append(now)
        return True
    
    @classmethod
    def get_remaining(cls, identifier: str) -> int:
        """Get remaining requests in window"""
        now = datetime.now(timezone.utc)
        window_start = now - timedelta(minutes=cls.WINDOW_MINUTES)
        
        if identifier not in cls._requests:
            return cls.MAX_REQUESTS
        
        recent = [t for t in cls._requests[identifier] if t > window_start]
        return max(0, cls.MAX_REQUESTS - len(recent))

# ============== CATEGORY LABELS ==============

CATEGORY_LABELS = {
    ComplaintCategory.ASSEDIO_MORAL: "Assédio moral",
    ComplaintCategory.ASSEDIO_SEXUAL: "Assédio sexual",
    ComplaintCategory.DISCRIMINACAO: "Discriminação",
    ComplaintCategory.CONFLITO_GRAVE: "Conflito grave / risco psicossocial",
    ComplaintCategory.CONDUTA_ANTIETICA: "Conduta antiética / fraude",
    ComplaintCategory.SEGURANCA_AMEACAS: "Segurança / ameaças",
    ComplaintCategory.OUTROS: "Outros"
}

STATUS_LABELS = {
    ComplaintStatus.RECEBIDA: "Recebida",
    ComplaintStatus.EM_ANALISE: "Em análise",
    ComplaintStatus.EM_APURACAO: "Em apuração",
    ComplaintStatus.CONCLUIDA: "Concluída"
}

URGENCY_LABELS = {
    ComplaintUrgency.BAIXA: "Baixa",
    ComplaintUrgency.MEDIA: "Média",
    ComplaintUrgency.ALTA: "Alta"
}

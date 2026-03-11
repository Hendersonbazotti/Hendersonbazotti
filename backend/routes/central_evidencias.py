"""
Central de Evidências NR-1 - Backend
Armazena e organiza toda documentação de compliance NR-1
Gerencia fluxo de assinaturas via link (SMS/WhatsApp)
"""

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse, FileResponse
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from enum import Enum
import uuid
import hashlib
import os
import io
import zipfile
import json
from pathlib import Path

router = APIRouter(prefix="/api/evidencias-nr1", tags=["Central de Evidências NR-1"])
security = HTTPBearer()

# Diretório base para armazenamento
STORAGE_BASE = Path("/app/backend/storage/companies")
STORAGE_BASE.mkdir(parents=True, exist_ok=True)

# Dependências injetadas
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


# ============ ENUMS ============

class DocumentType(str, Enum):
    ATA = "ata"
    PLANO_ACAO = "plano_acao"
    RELATORIO = "relatorio"
    DOSSIE = "dossie"
    POLITICA = "politica"
    LISTA_PRESENCA = "lista_presenca"
    EVIDENCIA_CAMPANHA = "evidencia_campanha"
    EVIDENCIA_PULSO = "evidencia_pulso"
    TREINAMENTO = "treinamento"
    OUTRO = "outro"

class DocumentStatus(str, Enum):
    DRAFT = "draft"
    SENT_FOR_SIGNATURE = "sent_for_signature"
    PARTIALLY_SIGNED = "partially_signed"
    SIGNED = "signed"
    ARCHIVED = "archived"

class SignerRole(str, Enum):
    RH = "rh"
    GESTOR = "gestor"
    COLABORADOR = "colaborador"

class SignatureMethod(str, Enum):
    DRAW = "draw"
    TYPED = "typed"
    OTP = "otp"

class SignatureStatus(str, Enum):
    PENDING = "pending"
    SIGNED = "signed"
    EXPIRED = "expired"
    REVOKED = "revoked"

class Visibility(str, Enum):
    RH_ONLY = "rh_only"
    MANAGEMENT = "management"
    COMPANY = "company"


# ============ MODELOS PYDANTIC ============

class DocumentCreate(BaseModel):
    type: DocumentType
    title: str
    description: Optional[str] = None
    sector_id: Optional[str] = None
    campaign_id: Optional[str] = None
    content_source: str = "html"  # html, markdown, json, pdf
    content: Optional[str] = None  # Conteúdo HTML/Markdown/JSON
    tags: List[str] = []
    visibility: Visibility = Visibility.RH_ONLY

class DocumentUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    content: Optional[str] = None
    tags: Optional[List[str]] = None
    visibility: Optional[Visibility] = None
    status: Optional[DocumentStatus] = None

class SignatureRequest(BaseModel):
    document_id: str
    signers: List[Dict[str, Any]]  # [{role, email, name, phone}]
    expires_days: int = 7
    send_sms: bool = False  # Zenvia mock por enquanto
    message_template: Optional[str] = None

class SignatureSubmit(BaseModel):
    signature_base64: Optional[str] = None  # Para método draw
    typed_name: Optional[str] = None  # Para método typed
    otp_code: Optional[str] = None  # Para método OTP
    method: SignatureMethod
    consent_lgpd: bool


# ============ HELPERS ============

def get_company_storage_path(company_id: str, year: str = None, month: str = None) -> Path:
    """Retorna o caminho de armazenamento para uma empresa"""
    if year is None:
        now = datetime.now(timezone.utc)
        year = now.strftime("%Y")
        month = now.strftime("%m")
    
    path = STORAGE_BASE / company_id / "evidencias" / year / month
    path.mkdir(parents=True, exist_ok=True)
    return path

def calculate_hash(content: str) -> str:
    """Calcula hash SHA-256 do conteúdo"""
    return hashlib.sha256(content.encode()).hexdigest()

def generate_secure_token() -> str:
    """Gera token seguro para link de assinatura"""
    return str(uuid.uuid4()) + "-" + str(uuid.uuid4())[:8]

async def get_user_from_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Wrapper para obter usuário atual"""
    return await get_current_user(credentials)

async def log_audit(company_id: str, action: str, details: Dict[str, Any], user_id: str = None):
    """Registra ação no log de auditoria"""
    if db is None:
        return
    
    await db.audit_logs_evidencias.insert_one({
        "id": str(uuid.uuid4()),
        "company_id": company_id,
        "action": action,
        "details": details,
        "user_id": user_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "created_at": datetime.now(timezone.utc)
    })


# ============ ENDPOINTS DE DOCUMENTOS ============

@router.get("/documentos/{company_id}")
async def listar_documentos(
    company_id: str,
    type: Optional[str] = None,
    status: Optional[str] = None,
    sector_id: Optional[str] = None,
    period: Optional[str] = None,  # YYYY-MM
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Lista todos os documentos de uma empresa com filtros"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    # Construir filtro
    filtro = {"company_id": company_id}
    # Também aceitar empresa_id para compatibilidade com seed
    filtro_alt = {"empresa_id": company_id}
    
    if type:
        filtro["type"] = type
        filtro_alt["type"] = type
    if status:
        filtro["status"] = status
        filtro_alt["status"] = status
    if sector_id:
        filtro["sector_id"] = sector_id
        filtro_alt["sector_id"] = sector_id
    if period:
        filtro["period_ref"] = period
        filtro_alt["period_ref"] = period
    if search:
        search_filter = [
            {"title": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
            {"tags": {"$in": [search]}}
        ]
        filtro["$or"] = search_filter
        filtro_alt["$or"] = search_filter
    
    # Buscar documentos da collection principal
    documentos = await db.evidencias_documentos.find(
        filtro,
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    # Se não encontrar, tentar a collection alternativa (evidencias_nr1_documentos)
    if not documentos:
        documentos = await db.evidencias_nr1_documentos.find(
            filtro_alt,
            {"_id": 0}
        ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    # Contar total (ambas collections)
    total = await db.evidencias_documentos.count_documents(filtro)
    if total == 0:
        total = await db.evidencias_nr1_documentos.count_documents(filtro_alt)
    
    # Estatísticas
    def count_docs(status_val):
        return db.evidencias_documentos.count_documents({**filtro, "status": status_val})
    
    def count_docs_alt(status_val):
        return db.evidencias_nr1_documentos.count_documents({**filtro_alt, "status": status_val})
    
    draft_count = await count_docs("draft")
    if draft_count == 0:
        draft_count = await count_docs_alt("draft")
    
    sent_count = await count_docs("sent_for_signature")
    if sent_count == 0:
        sent_count = await count_docs_alt("sent_for_signature")
    
    signed_count = await count_docs("signed")
    if signed_count == 0:
        signed_count = await count_docs_alt("signed")
    
    partial_count = await count_docs("partially_signed")
    if partial_count == 0:
        partial_count = await count_docs_alt("partially_signed")
    
    stats = {
        "total": total,
        "draft": draft_count,
        "sent_for_signature": sent_count,
        "signed": signed_count,
        "partially_signed": partial_count
    }
    
    return {
        "documentos": documentos,
        "total": total,
        "stats": stats,
        "skip": skip,
        "limit": limit
    }


@router.get("/documentos/{company_id}/{document_id}")
async def obter_documento(
    company_id: str,
    document_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Obtém detalhes de um documento específico"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    documento = await db.evidencias_documentos.find_one(
        {"id": document_id, "company_id": company_id},
        {"_id": 0}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    # Buscar assinaturas
    assinaturas = await db.evidencias_assinaturas.find(
        {"document_id": document_id},
        {"_id": 0}
    ).to_list(100)
    
    # Buscar histórico de versões
    versoes = await db.evidencias_versoes.find(
        {"document_id": document_id},
        {"_id": 0}
    ).sort("version", -1).to_list(20)
    
    # Buscar logs de auditoria
    logs = await db.audit_logs_evidencias.find(
        {"details.document_id": document_id},
        {"_id": 0}
    ).sort("timestamp", -1).limit(50).to_list(50)
    
    return {
        "documento": documento,
        "assinaturas": assinaturas,
        "versoes": versoes,
        "audit_logs": logs,
        "stats": {
            "total_assinaturas": len(assinaturas),
            "assinaturas_pendentes": len([a for a in assinaturas if a.get("status") == "pending"]),
            "assinaturas_concluidas": len([a for a in assinaturas if a.get("status") == "signed"])
        }
    }


@router.post("/documentos/{company_id}")
async def criar_documento(
    company_id: str,
    documento: DocumentCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Cria um novo documento"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    now = datetime.now(timezone.utc)
    document_id = str(uuid.uuid4())
    period_ref = now.strftime("%Y-%m")
    
    # Calcular hash do conteúdo
    content_hash = calculate_hash(documento.content or "")
    
    doc = {
        "id": document_id,
        "company_id": company_id,
        "type": documento.type.value,
        "title": documento.title,
        "description": documento.description,
        "sector_id": documento.sector_id,
        "campaign_id": documento.campaign_id,
        "created_by_user_id": user.get("id") or user.get("_id"),
        "created_by_name": user.get("name"),
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
        "status": DocumentStatus.DRAFT.value,
        "version": 1,
        "content_source": documento.content_source,
        "content": documento.content,
        "content_hash_sha256": content_hash,
        "file_path": None,
        "tags": documento.tags,
        "period_ref": period_ref,
        "visibility": documento.visibility.value,
        "required_signatures": 0,
        "completed_signatures": 0
    }
    
    await db.evidencias_documentos.insert_one(doc)
    
    # Criar primeira versão
    await db.evidencias_versoes.insert_one({
        "id": str(uuid.uuid4()),
        "document_id": document_id,
        "version": 1,
        "content": documento.content,
        "content_hash": content_hash,
        "created_at": now.isoformat(),
        "created_by_user_id": user.get("id") or user.get("_id")
    })
    
    # Log de auditoria
    await log_audit(
        company_id, 
        "document_created", 
        {"document_id": document_id, "type": documento.type.value, "title": documento.title},
        user.get("id") or user.get("_id")
    )
    
    return {
        "success": True,
        "document_id": document_id,
        "message": "Documento criado com sucesso"
    }


@router.put("/documentos/{company_id}/{document_id}")
async def atualizar_documento(
    company_id: str,
    document_id: str,
    update: DocumentUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Atualiza um documento existente"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    # Buscar documento atual
    doc_atual = await db.evidencias_documentos.find_one({"id": document_id, "company_id": company_id})
    if not doc_atual:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    now = datetime.now(timezone.utc)
    update_data = {"updated_at": now.isoformat()}
    
    # Aplicar atualizações
    if update.title:
        update_data["title"] = update.title
    if update.description is not None:
        update_data["description"] = update.description
    if update.tags is not None:
        update_data["tags"] = update.tags
    if update.visibility:
        update_data["visibility"] = update.visibility.value
    if update.status:
        update_data["status"] = update.status.value
    
    # Se conteúdo mudou, criar nova versão
    if update.content and update.content != doc_atual.get("content"):
        new_version = doc_atual.get("version", 1) + 1
        content_hash = calculate_hash(update.content)
        
        update_data["content"] = update.content
        update_data["content_hash_sha256"] = content_hash
        update_data["version"] = new_version
        
        # Salvar versão
        await db.evidencias_versoes.insert_one({
            "id": str(uuid.uuid4()),
            "document_id": document_id,
            "version": new_version,
            "content": update.content,
            "content_hash": content_hash,
            "created_at": now.isoformat(),
            "created_by_user_id": user.get("id") or user.get("_id")
        })
        
        await log_audit(
            company_id, 
            "document_versioned", 
            {"document_id": document_id, "version": new_version},
            user.get("id") or user.get("_id")
        )
    
    await db.evidencias_documentos.update_one(
        {"id": document_id},
        {"$set": update_data}
    )
    
    return {"success": True, "message": "Documento atualizado"}


@router.delete("/documentos/{company_id}/{document_id}")
async def arquivar_documento(
    company_id: str,
    document_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Arquiva um documento (não deleta, muda status)"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    result = await db.evidencias_documentos.update_one(
        {"id": document_id, "company_id": company_id},
        {"$set": {
            "status": "archived",
            "archived_at": datetime.now(timezone.utc).isoformat(),
            "archived_by": user.get("id") or user.get("_id")
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    await log_audit(
        company_id, 
        "document_archived", 
        {"document_id": document_id},
        user.get("id") or user.get("_id")
    )
    
    return {"success": True, "message": "Documento arquivado"}


# ============ ENDPOINTS DE ASSINATURA ============

@router.post("/assinaturas/solicitar")
async def solicitar_assinaturas(
    request: SignatureRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Envia solicitações de assinatura para múltiplos signatários"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    # Buscar documento
    documento = await db.evidencias_documentos.find_one({"id": request.document_id})
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    company_id = documento.get("company_id")
    now = datetime.now(timezone.utc)
    expires_at = (now + timedelta(days=request.expires_days)).isoformat()
    
    links_gerados = []
    
    for signer in request.signers:
        token = generate_secure_token()
        signature_id = str(uuid.uuid4())
        
        # Criar registro de assinatura pendente
        signature_doc = {
            "id": signature_id,
            "document_id": request.document_id,
            "company_id": company_id,
            "token": token,
            "signer_role": signer.get("role", "colaborador"),
            "signer_email": signer.get("email"),
            "signer_name": signer.get("name"),
            "signer_phone": signer.get("phone"),
            "signer_user_id": signer.get("user_id"),
            "status": "pending",
            "created_at": now.isoformat(),
            "expires_at": expires_at,
            "created_by_user_id": user.get("id") or user.get("_id"),
            "signed_at": None,
            "signature_method": None,
            "signature_image_path": None,
            "ip_address": None,
            "user_agent": None,
            "consent_lgpd": False,
            "consent_lgpd_at": None,
            "signature_hash": None
        }
        
        await db.evidencias_assinaturas.insert_one(signature_doc)
        
        # Criar link de assinatura
        link_doc = {
            "id": str(uuid.uuid4()),
            "document_id": request.document_id,
            "signature_id": signature_id,
            "company_id": company_id,
            "token": token,
            "signer_email": signer.get("email"),
            "signer_name": signer.get("name"),
            "signer_phone": signer.get("phone"),
            "status": "active",
            "created_at": now.isoformat(),
            "expires_at": expires_at,
            "created_by_user_id": user.get("id") or user.get("_id")
        }
        
        await db.evidencias_signature_links.insert_one(link_doc)
        
        # Gerar link
        link = f"/assinar-evidencia/{token}"
        
        # Montar mensagem para WhatsApp/SMS
        mensagem = request.message_template or f"""NR-1 SOCIAL: Assinatura digital solicitada.

Documento: {documento.get('title')}
Acesse: {{BASE_URL}}{link}

Válido até {expires_at[:10]}."""

        links_gerados.append({
            "signer_name": signer.get("name"),
            "signer_email": signer.get("email"),
            "signer_phone": signer.get("phone"),
            "token": token,
            "link": link,
            "mensagem_whatsapp": mensagem,
            "expires_at": expires_at
        })
        
        # Log de auditoria
        await log_audit(
            company_id, 
            "signature_link_created", 
            {
                "document_id": request.document_id,
                "signature_id": signature_id,
                "signer_name": signer.get("name"),
                "signer_email": signer.get("email")
            },
            user.get("id") or user.get("_id")
        )
        
        # Enviar SMS (mock por enquanto - implementar Zenvia depois)
        if request.send_sms and signer.get("phone"):
            await log_audit(
                company_id,
                "signature_sms_sent_mock",
                {
                    "document_id": request.document_id,
                    "phone": signer.get("phone"),
                    "message": "SMS enviado (mock - Zenvia não configurado)"
                },
                user.get("id") or user.get("_id")
            )
    
    # Atualizar documento
    await db.evidencias_documentos.update_one(
        {"id": request.document_id},
        {"$set": {
            "status": "sent_for_signature",
            "required_signatures": len(request.signers),
            "updated_at": now.isoformat()
        }}
    )
    
    return {
        "success": True,
        "total_enviados": len(links_gerados),
        "links": links_gerados,
        "message": f"{len(links_gerados)} solicitação(ões) de assinatura criada(s)"
    }


@router.get("/assinaturas/verificar/{token}")
async def verificar_link_assinatura(token: str, request: Request):
    """Endpoint público para verificar link de assinatura"""
    if db is None:
        raise HTTPException(status_code=500, detail="Serviço indisponível")
    
    # Buscar link
    link = await db.evidencias_signature_links.find_one({"token": token}, {"_id": 0})
    
    if not link:
        raise HTTPException(status_code=404, detail="Link de assinatura inválido ou expirado")
    
    # Verificar expiração
    if link.get("expires_at"):
        expires = datetime.fromisoformat(link["expires_at"].replace("Z", "+00:00"))
        if datetime.now(timezone.utc) > expires:
            await db.evidencias_signature_links.update_one(
                {"token": token},
                {"$set": {"status": "expired"}}
            )
            raise HTTPException(status_code=410, detail="Link expirado")
    
    if link.get("status") == "used":
        # Buscar assinatura
        assinatura = await db.evidencias_assinaturas.find_one(
            {"token": token},
            {"_id": 0, "signed_at": 1}
        )
        return {
            "status": "already_signed",
            "signed_at": assinatura.get("signed_at") if assinatura else None,
            "message": "Este documento já foi assinado"
        }
    
    if link.get("status") == "expired":
        raise HTTPException(status_code=410, detail="Link expirado")
    
    # Buscar documento
    documento = await db.evidencias_documentos.find_one(
        {"id": link.get("document_id")},
        {"_id": 0, "title": 1, "description": 1, "type": 1, "content": 1, "content_source": 1}
    )
    
    if not documento:
        raise HTTPException(status_code=404, detail="Documento não encontrado")
    
    return {
        "status": "pending",
        "signer_name": link.get("signer_name"),
        "documento": {
            "title": documento.get("title"),
            "description": documento.get("description"),
            "type": documento.get("type"),
            "content": documento.get("content"),
            "content_source": documento.get("content_source")
        },
        "expires_at": link.get("expires_at")
    }


@router.post("/assinaturas/assinar/{token}")
async def assinar_documento(token: str, dados: SignatureSubmit, request: Request):
    """Endpoint público para submeter assinatura"""
    if db is None:
        raise HTTPException(status_code=500, detail="Serviço indisponível")
    
    # Verificar link
    link = await db.evidencias_signature_links.find_one({"token": token})
    
    if not link:
        raise HTTPException(status_code=404, detail="Link inválido")
    
    if link.get("status") == "used":
        raise HTTPException(status_code=400, detail="Documento já assinado")
    
    if link.get("status") == "expired":
        raise HTTPException(status_code=410, detail="Link expirado")
    
    if not dados.consent_lgpd:
        raise HTTPException(status_code=400, detail="Aceite LGPD obrigatório")
    
    now = datetime.now(timezone.utc)
    company_id = link.get("company_id")
    document_id = link.get("document_id")
    signature_id = link.get("signature_id")
    
    # Capturar dados do request
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    
    # Processar assinatura
    signature_image_path = None
    
    if dados.method == SignatureMethod.DRAW and dados.signature_base64:
        # Salvar imagem da assinatura
        import base64
        try:
            img_data = dados.signature_base64
            if "base64," in img_data:
                img_data = img_data.split("base64,")[1]
            
            img_bytes = base64.b64decode(img_data)
            
            # Salvar arquivo
            storage_path = get_company_storage_path(company_id)
            filename = f"assinatura_{signature_id}.png"
            file_path = storage_path / "assinaturas" / filename
            file_path.parent.mkdir(parents=True, exist_ok=True)
            
            with open(file_path, "wb") as f:
                f.write(img_bytes)
            
            signature_image_path = str(file_path.relative_to(STORAGE_BASE.parent))
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Erro ao processar assinatura: {str(e)}")
    
    # Criar hash da assinatura
    signature_content = f"{document_id}:{signature_id}:{now.isoformat()}:{client_ip}"
    signature_hash = hashlib.sha256(signature_content.encode()).hexdigest()
    
    # Atualizar assinatura
    await db.evidencias_assinaturas.update_one(
        {"id": signature_id},
        {"$set": {
            "status": "signed",
            "signed_at": now.isoformat(),
            "signature_method": dados.method.value,
            "signature_image_path": signature_image_path,
            "typed_name": dados.typed_name,
            "ip_address": client_ip,
            "user_agent": user_agent,
            "consent_lgpd": True,
            "consent_lgpd_at": now.isoformat(),
            "signature_hash": signature_hash
        }}
    )
    
    # Marcar link como usado
    await db.evidencias_signature_links.update_one(
        {"token": token},
        {"$set": {"status": "used", "used_at": now.isoformat()}}
    )
    
    # Verificar se todas assinaturas foram feitas
    documento = await db.evidencias_documentos.find_one({"id": document_id})
    if documento:
        total_assinaturas = await db.evidencias_assinaturas.count_documents({
            "document_id": document_id,
            "status": "signed"
        })
        required = documento.get("required_signatures", 0)
        
        new_status = "signed" if total_assinaturas >= required else "partially_signed"
        
        await db.evidencias_documentos.update_one(
            {"id": document_id},
            {"$set": {
                "status": new_status,
                "completed_signatures": total_assinaturas,
                "updated_at": now.isoformat()
            }}
        )
    
    # Log de auditoria
    await log_audit(
        company_id,
        "signature_completed",
        {
            "document_id": document_id,
            "signature_id": signature_id,
            "signer_name": link.get("signer_name"),
            "method": dados.method.value,
            "ip": client_ip,
            "signature_hash": signature_hash
        }
    )
    
    return {
        "success": True,
        "message": "Assinatura registrada com sucesso!",
        "signed_at": now.isoformat(),
        "signature_hash": signature_hash
    }


# ============ ENDPOINTS DE EXPORTAÇÃO ============

@router.get("/exportar/{company_id}")
async def exportar_periodo_zip(
    company_id: str,
    period: str,  # YYYY-MM
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Exporta todos os documentos de um período como ZIP"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    user = await get_user_from_token(credentials)
    
    # Buscar documentos do período
    documentos = await db.evidencias_documentos.find(
        {"company_id": company_id, "period_ref": period},
        {"_id": 0}
    ).to_list(500)
    
    if not documentos:
        raise HTTPException(status_code=404, detail="Nenhum documento encontrado no período")
    
    # Criar ZIP em memória
    zip_buffer = io.BytesIO()
    
    with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:
        # Manifesto com hashes
        manifesto = {
            "empresa_id": company_id,
            "periodo": period,
            "exportado_em": datetime.now(timezone.utc).isoformat(),
            "exportado_por": user.get("name"),
            "total_documentos": len(documentos),
            "documentos": []
        }
        
        for doc in documentos:
            doc_info = {
                "id": doc.get("id"),
                "titulo": doc.get("title"),
                "tipo": doc.get("type"),
                "status": doc.get("status"),
                "hash": doc.get("content_hash_sha256"),
                "versao": doc.get("version"),
                "criado_em": doc.get("created_at")
            }
            manifesto["documentos"].append(doc_info)
            
            # Adicionar conteúdo do documento
            content = doc.get("content", "")
            if content:
                filename = f"documentos/{doc.get('type')}_{doc.get('id')[:8]}.html"
                zip_file.writestr(filename, content)
            
            # Buscar assinaturas
            assinaturas = await db.evidencias_assinaturas.find(
                {"document_id": doc.get("id"), "status": "signed"},
                {"_id": 0}
            ).to_list(100)
            
            if assinaturas:
                assinaturas_json = json.dumps(assinaturas, indent=2, default=str)
                zip_file.writestr(
                    f"assinaturas/{doc.get('id')[:8]}_assinaturas.json",
                    assinaturas_json
                )
        
        # Adicionar manifesto
        zip_file.writestr("manifesto.json", json.dumps(manifesto, indent=2, default=str))
    
    zip_buffer.seek(0)
    
    # Log de auditoria
    await log_audit(
        company_id,
        "document_exported_zip",
        {"period": period, "total_documentos": len(documentos)},
        user.get("id") or user.get("_id")
    )
    
    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={
            "Content-Disposition": f"attachment; filename=evidencias_nr1_{company_id}_{period}.zip"
        }
    )


# ============ ENDPOINTS DE ESTATÍSTICAS ============

@router.get("/estatisticas/{company_id}")
async def obter_estatisticas(
    company_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Retorna estatísticas gerais da Central de Evidências"""
    if db is None:
        raise HTTPException(status_code=500, detail="Database não inicializado")
    
    # Contagens por status
    total = await db.evidencias_documentos.count_documents({"company_id": company_id})
    draft = await db.evidencias_documentos.count_documents({"company_id": company_id, "status": "draft"})
    sent = await db.evidencias_documentos.count_documents({"company_id": company_id, "status": "sent_for_signature"})
    partial = await db.evidencias_documentos.count_documents({"company_id": company_id, "status": "partially_signed"})
    signed = await db.evidencias_documentos.count_documents({"company_id": company_id, "status": "signed"})
    archived = await db.evidencias_documentos.count_documents({"company_id": company_id, "status": "archived"})
    
    # Contagens por tipo
    tipos = {}
    for tipo in DocumentType:
        count = await db.evidencias_documentos.count_documents({"company_id": company_id, "type": tipo.value})
        if count > 0:
            tipos[tipo.value] = count
    
    # Assinaturas pendentes
    assinaturas_pendentes = await db.evidencias_assinaturas.count_documents({
        "company_id": company_id,
        "status": "pending"
    })
    
    # Documentos recentes (últimos 30 dias)
    thirty_days_ago = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
    recentes = await db.evidencias_documentos.count_documents({
        "company_id": company_id,
        "created_at": {"$gte": thirty_days_ago}
    })
    
    return {
        "total": total,
        "por_status": {
            "draft": draft,
            "sent_for_signature": sent,
            "partially_signed": partial,
            "signed": signed,
            "archived": archived
        },
        "por_tipo": tipos,
        "assinaturas_pendentes": assinaturas_pendentes,
        "documentos_ultimos_30_dias": recentes
    }


# ============ TIPOS DE DOCUMENTO (LABELS) ============

@router.get("/tipos-documento")
async def listar_tipos_documento():
    """Lista todos os tipos de documento disponíveis"""
    return {
        "tipos": [
            {"value": "ata", "label": "Ata de Reunião"},
            {"value": "plano_acao", "label": "Plano de Ação"},
            {"value": "relatorio", "label": "Relatório"},
            {"value": "dossie", "label": "Dossiê"},
            {"value": "politica", "label": "Política/Comunicado"},
            {"value": "lista_presenca", "label": "Lista de Presença"},
            {"value": "evidencia_campanha", "label": "Evidência de Campanha"},
            {"value": "evidencia_pulso", "label": "Evidência de Pulso"},
            {"value": "treinamento", "label": "Treinamento"},
            {"value": "outro", "label": "Outro"}
        ]
    }

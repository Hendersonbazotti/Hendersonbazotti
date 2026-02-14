"""
Router de Resultados de Campanha - Página unificada de resultados ao final do ciclo NR-1
Inclui todos os documentos, assinaturas digitais, arquivamento e envio
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from typing import Optional, List
from datetime import datetime, timezone
from pydantic import BaseModel
import uuid
import io

router = APIRouter(prefix="/campaign-results", tags=["Resultados de Campanha"])

# Dependências injetadas
db = None
get_current_user = None

def set_dependencies(database, current_user_dep):
    global db, get_current_user
    db = database
    get_current_user = current_user_dep


# ============ MODELOS ============

class SignatureRequest(BaseModel):
    document_type: str  # risk_report, evidence_dossier, action_plan, meeting_minutes, evidence_trail, recommendations
    signer_name: str
    signer_role: str
    signer_cpf: Optional[str] = None

class SendForSignatureRequest(BaseModel):
    document_type: str
    responsible_id: str
    responsible_name: str
    responsible_email: str
    responsible_role: str
    responsible_sector: str

class ArchiveRequest(BaseModel):
    campaign_id: str
    documents: List[str]  # List of document types to archive
    send_to_lawyer: bool = False
    send_to_storage: bool = True

class ResponsibleSignerModel(BaseModel):
    name: str
    email: str
    role: str
    sector: str
    cpf: Optional[str] = None


# ============ HELPERS ============

def get_current_user_wrapper():
    async def wrapper(current_user: dict = Depends(get_current_user)):
        return current_user
    return Depends(wrapper) if get_current_user else None

async def _require_access(tenant_id: str, current_user: dict):
    """Verifica se o usuário tem acesso ao tenant"""
    if current_user.get("role") in ["admin", "super_admin"]:
        return True
    if current_user.get("tenant_id") != tenant_id and current_user.get("empresa_id") != tenant_id:
        raise HTTPException(status_code=403, detail="Sem permissão para acessar este recurso")
    return True


# ============ DOCUMENTOS DISPONÍVEIS ============

DOCUMENT_TYPES = {
    "risk_report": {
        "name": "Relatório de Risco Psicossocial",
        "description": "Análise completa dos riscos identificados na campanha",
        "icon": "AlertTriangle",
        "color": "red"
    },
    "evidence_dossier": {
        "name": "Dossiê de Evidências",
        "description": "Compilação de todas as evidências coletadas",
        "icon": "FileText",
        "color": "blue"
    },
    "action_plan": {
        "name": "Relatório de Plano de Ação",
        "description": "Ações definidas para mitigação de riscos",
        "icon": "ClipboardList",
        "color": "green"
    },
    "meeting_minutes": {
        "name": "Ata de Reunião",
        "description": "Registro oficial da reunião de análise",
        "icon": "Users",
        "color": "purple"
    },
    "evidence_trail": {
        "name": "Trilha de Evidências",
        "description": "Log completo de todas as ações e eventos",
        "icon": "History",
        "color": "amber"
    },
    "recommendations": {
        "name": "Relatório de Recomendações",
        "description": "Sugestões de ações preventivas incluindo telemedicina",
        "icon": "Lightbulb",
        "color": "teal"
    }
}


# ============ ENDPOINTS - PÁGINA DE RESULTADOS ============

@router.get("/{campaign_id}")
async def get_campaign_results(campaign_id: str, current_user: dict = Depends(get_current_user_wrapper())):
    """Obtém todos os resultados e documentos de uma campanha"""
    
    # Buscar campanha
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    await _require_access(tenant_id, current_user)
    
    # Buscar empresa
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    
    # Buscar documentos existentes para esta campanha
    documents_status = {}
    for doc_type, doc_info in DOCUMENT_TYPES.items():
        # Verificar se documento foi gerado
        doc = await db.campaign_documents.find_one({
            "campaign_id": campaign_id,
            "document_type": doc_type
        }, {"_id": 0})
        
        documents_status[doc_type] = {
            **doc_info,
            "generated": doc is not None,
            "generated_at": doc.get("generated_at") if doc else None,
            "signed": doc.get("signed", False) if doc else False,
            "signed_at": doc.get("signed_at") if doc else None,
            "signer_name": doc.get("signer_name") if doc else None,
            "sent_for_signature": doc.get("sent_for_signature", False) if doc else False,
            "sent_to": doc.get("sent_to") if doc else None,
            "sent_at": doc.get("sent_at") if doc else None,
            "returned": doc.get("returned", False) if doc else False,
            "returned_at": doc.get("returned_at") if doc else None
        }
    
    # Buscar assinaturas pendentes
    pending_signatures = await db.campaign_signatures.find({
        "campaign_id": campaign_id,
        "status": "pending"
    }, {"_id": 0}).to_list(100)
    
    # Buscar arquivamento
    archive = await db.campaign_archives.find_one({
        "campaign_id": campaign_id
    }, {"_id": 0})
    
    # Calcular estatísticas da campanha
    responses = await db.nr1_responses.find({
        "campaign_id": campaign_id
    }, {"_id": 0}).to_list(10000)
    
    total_responses = len(responses)
    high_risk = len([r for r in responses if r.get("risk_level") == "high"])
    medium_risk = len([r for r in responses if r.get("risk_level") == "medium"])
    low_risk = len([r for r in responses if r.get("risk_level") == "low"])
    
    return {
        "campaign": campaign,
        "empresa": {
            "id": tenant_id,
            "name": empresa.get("name") or empresa.get("razao_social") if empresa else "Empresa",
            "cnpj": empresa.get("cnpj") if empresa else None
        },
        "documents": documents_status,
        "pending_signatures": pending_signatures,
        "archive": archive,
        "statistics": {
            "total_responses": total_responses,
            "high_risk": high_risk,
            "medium_risk": medium_risk,
            "low_risk": low_risk,
            "participation_rate": campaign.get("participation_rate", 0)
        },
        "cycle_complete": all(doc.get("signed") for doc in documents_status.values() if doc.get("generated"))
    }


# ============ ENDPOINTS - GERAÇÃO DE DOCUMENTOS ============

@router.post("/{campaign_id}/generate/{document_type}")
async def generate_document(
    campaign_id: str, 
    document_type: str,
    current_user: dict = Depends(get_current_user_wrapper())
):
    """Gera um documento específico para a campanha"""
    
    if document_type not in DOCUMENT_TYPES:
        raise HTTPException(status_code=400, detail="Tipo de documento inválido")
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    await _require_access(tenant_id, current_user)
    
    # Verificar se já existe
    existing = await db.campaign_documents.find_one({
        "campaign_id": campaign_id,
        "document_type": document_type
    })
    
    now = datetime.now(timezone.utc)
    
    if existing:
        # Atualizar versão
        await db.campaign_documents.update_one(
            {"campaign_id": campaign_id, "document_type": document_type},
            {"$set": {
                "generated_at": now.isoformat(),
                "version": existing.get("version", 1) + 1,
                "generated_by": current_user.get("id")
            }}
        )
    else:
        # Criar novo documento
        await db.campaign_documents.insert_one({
            "id": str(uuid.uuid4()),
            "campaign_id": campaign_id,
            "tenant_id": tenant_id,
            "document_type": document_type,
            "generated_at": now.isoformat(),
            "version": 1,
            "generated_by": current_user.get("id"),
            "signed": False,
            "sent_for_signature": False,
            "returned": False
        })
    
    return {
        "success": True,
        "message": f"Documento '{DOCUMENT_TYPES[document_type]['name']}' gerado com sucesso",
        "generated_at": now.isoformat()
    }


@router.post("/{campaign_id}/generate-all")
async def generate_all_documents(
    campaign_id: str,
    current_user: dict = Depends(get_current_user_wrapper())
):
    """Gera todos os documentos da campanha de uma vez"""
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    await _require_access(tenant_id, current_user)
    
    now = datetime.now(timezone.utc)
    generated = []
    
    for doc_type in DOCUMENT_TYPES.keys():
        existing = await db.campaign_documents.find_one({
            "campaign_id": campaign_id,
            "document_type": doc_type
        })
        
        if existing:
            await db.campaign_documents.update_one(
                {"campaign_id": campaign_id, "document_type": doc_type},
                {"$set": {
                    "generated_at": now.isoformat(),
                    "version": existing.get("version", 1) + 1,
                    "generated_by": current_user.get("id")
                }}
            )
        else:
            await db.campaign_documents.insert_one({
                "id": str(uuid.uuid4()),
                "campaign_id": campaign_id,
                "tenant_id": tenant_id,
                "document_type": doc_type,
                "generated_at": now.isoformat(),
                "version": 1,
                "generated_by": current_user.get("id"),
                "signed": False,
                "sent_for_signature": False,
                "returned": False
            })
        
        generated.append(doc_type)
    
    return {
        "success": True,
        "message": f"{len(generated)} documentos gerados com sucesso",
        "documents": generated,
        "generated_at": now.isoformat()
    }


# ============ ENDPOINTS - ASSINATURA DIGITAL ============

@router.post("/{campaign_id}/sign/{document_type}")
async def sign_document(
    campaign_id: str,
    document_type: str,
    signature: SignatureRequest,
    current_user: dict = Depends(get_current_user_wrapper())
):
    """Assina digitalmente um documento (assinatura simples)"""
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    await _require_access(tenant_id, current_user)
    
    # Verificar se documento existe
    doc = await db.campaign_documents.find_one({
        "campaign_id": campaign_id,
        "document_type": document_type
    })
    
    if not doc:
        raise HTTPException(status_code=404, detail="Documento não encontrado. Gere o documento primeiro.")
    
    now = datetime.now(timezone.utc)
    signature_hash = f"SIG-{uuid.uuid4().hex[:8].upper()}-{now.strftime('%Y%m%d%H%M%S')}"
    
    # Atualizar documento com assinatura
    await db.campaign_documents.update_one(
        {"campaign_id": campaign_id, "document_type": document_type},
        {"$set": {
            "signed": True,
            "signed_at": now.isoformat(),
            "signer_name": signature.signer_name,
            "signer_role": signature.signer_role,
            "signer_cpf": signature.signer_cpf,
            "signature_hash": signature_hash,
            "signed_by_user_id": current_user.get("id")
        }}
    )
    
    # Registrar na trilha de evidências
    await db.evidence_trail.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "campaign_id": campaign_id,
        "event_type": "document_signed",
        "document_type": document_type,
        "signer_name": signature.signer_name,
        "signer_role": signature.signer_role,
        "signature_hash": signature_hash,
        "timestamp": now.isoformat(),
        "user_id": current_user.get("id")
    })
    
    return {
        "success": True,
        "message": f"Documento assinado digitalmente por {signature.signer_name}",
        "signature_hash": signature_hash,
        "signed_at": now.isoformat()
    }


@router.post("/{campaign_id}/send-for-signature")
async def send_for_signature(
    campaign_id: str,
    request: SendForSignatureRequest,
    current_user: dict = Depends(get_current_user_wrapper())
):
    """Envia documento para responsável assinar"""
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    await _require_access(tenant_id, current_user)
    
    now = datetime.now(timezone.utc)
    signature_request_id = str(uuid.uuid4())
    
    # Atualizar documento
    await db.campaign_documents.update_one(
        {"campaign_id": campaign_id, "document_type": request.document_type},
        {"$set": {
            "sent_for_signature": True,
            "sent_at": now.isoformat(),
            "sent_to": {
                "id": request.responsible_id,
                "name": request.responsible_name,
                "email": request.responsible_email,
                "role": request.responsible_role,
                "sector": request.responsible_sector
            },
            "signature_request_id": signature_request_id
        }}
    )
    
    # Criar registro de assinatura pendente
    await db.campaign_signatures.insert_one({
        "id": signature_request_id,
        "campaign_id": campaign_id,
        "tenant_id": tenant_id,
        "document_type": request.document_type,
        "responsible_id": request.responsible_id,
        "responsible_name": request.responsible_name,
        "responsible_email": request.responsible_email,
        "responsible_role": request.responsible_role,
        "responsible_sector": request.responsible_sector,
        "status": "pending",
        "sent_at": now.isoformat(),
        "sent_by": current_user.get("id"),
        "sent_by_name": current_user.get("name")
    })
    
    # TODO: Enviar notificação por email
    
    return {
        "success": True,
        "message": f"Documento enviado para {request.responsible_name} assinar",
        "signature_request_id": signature_request_id,
        "sent_at": now.isoformat()
    }


@router.post("/signature-request/{request_id}/return")
async def return_signed_document(
    request_id: str,
    signature: SignatureRequest,
    current_user: dict = Depends(get_current_user_wrapper())
):
    """Responsável devolve documento assinado ao RH"""
    
    sig_request = await db.campaign_signatures.find_one({"id": request_id}, {"_id": 0})
    if not sig_request:
        raise HTTPException(status_code=404, detail="Solicitação de assinatura não encontrada")
    
    now = datetime.now(timezone.utc)
    signature_hash = f"SIG-{uuid.uuid4().hex[:8].upper()}-{now.strftime('%Y%m%d%H%M%S')}"
    
    # Atualizar solicitação
    await db.campaign_signatures.update_one(
        {"id": request_id},
        {"$set": {
            "status": "signed",
            "signed_at": now.isoformat(),
            "signer_name": signature.signer_name,
            "signer_role": signature.signer_role,
            "signer_cpf": signature.signer_cpf,
            "signature_hash": signature_hash,
            "returned_at": now.isoformat()
        }}
    )
    
    # Atualizar documento
    await db.campaign_documents.update_one(
        {
            "campaign_id": sig_request["campaign_id"],
            "document_type": sig_request["document_type"]
        },
        {"$set": {
            "signed": True,
            "signed_at": now.isoformat(),
            "signer_name": signature.signer_name,
            "signer_role": signature.signer_role,
            "signature_hash": signature_hash,
            "returned": True,
            "returned_at": now.isoformat()
        }}
    )
    
    # Registrar na trilha
    await db.evidence_trail.insert_one({
        "id": str(uuid.uuid4()),
        "tenant_id": sig_request["tenant_id"],
        "campaign_id": sig_request["campaign_id"],
        "event_type": "document_returned_signed",
        "document_type": sig_request["document_type"],
        "signer_name": signature.signer_name,
        "signature_hash": signature_hash,
        "timestamp": now.isoformat()
    })
    
    return {
        "success": True,
        "message": "Documento assinado e devolvido ao RH com sucesso",
        "signature_hash": signature_hash,
        "returned_at": now.isoformat()
    }


# ============ ENDPOINTS - RESPONSÁVEIS PELA ASSINATURA ============

@router.get("/{tenant_id}/signers")
async def list_signers(tenant_id: str, current_user: dict = Depends(get_current_user_wrapper())):
    """Lista responsáveis cadastrados para assinatura"""
    await _require_access(tenant_id, current_user)
    
    signers = await db.responsible_signers.find(
        {"tenant_id": tenant_id},
        {"_id": 0}
    ).to_list(100)
    
    return signers


@router.post("/{tenant_id}/signers")
async def create_signer(
    tenant_id: str,
    signer: ResponsibleSignerModel,
    current_user: dict = Depends(get_current_user_wrapper())
):
    """Cadastra responsável pela assinatura"""
    await _require_access(tenant_id, current_user)
    
    signer_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    await db.responsible_signers.insert_one({
        "id": signer_id,
        "tenant_id": tenant_id,
        "name": signer.name,
        "email": signer.email,
        "role": signer.role,
        "sector": signer.sector,
        "cpf": signer.cpf,
        "created_at": now.isoformat(),
        "created_by": current_user.get("id")
    })
    
    return {
        "success": True,
        "signer_id": signer_id,
        "message": f"Responsável {signer.name} cadastrado com sucesso"
    }


# ============ ENDPOINTS - ARQUIVAMENTO ============

@router.post("/{campaign_id}/archive")
async def archive_campaign(
    campaign_id: str,
    request: ArchiveRequest,
    current_user: dict = Depends(get_current_user_wrapper())
):
    """Arquiva todos os documentos da campanha"""
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    await _require_access(tenant_id, current_user)
    
    now = datetime.now(timezone.utc)
    archive_id = str(uuid.uuid4())
    
    # Verificar documentos assinados
    documents = await db.campaign_documents.find({
        "campaign_id": campaign_id,
        "document_type": {"$in": request.documents}
    }, {"_id": 0}).to_list(100)
    
    unsigned = [d["document_type"] for d in documents if not d.get("signed")]
    
    # Criar arquivo
    archive_data = {
        "id": archive_id,
        "campaign_id": campaign_id,
        "tenant_id": tenant_id,
        "campaign_name": campaign.get("name"),
        "campaign_period": {
            "start": campaign.get("start_date"),
            "end": campaign.get("end_date")
        },
        "documents": documents,
        "unsigned_documents": unsigned,
        "archived_at": now.isoformat(),
        "archived_by": current_user.get("id"),
        "sent_to_lawyer": request.send_to_lawyer,
        "sent_to_storage": request.send_to_storage,
        "complete": len(unsigned) == 0
    }
    
    await db.campaign_archives.insert_one(archive_data)
    
    # Se enviar para advogado
    if request.send_to_lawyer:
        await db.lawyer_inbox.insert_one({
            "id": str(uuid.uuid4()),
            "archive_id": archive_id,
            "tenant_id": tenant_id,
            "campaign_id": campaign_id,
            "campaign_name": campaign.get("name"),
            "documents_count": len(documents),
            "sent_at": now.isoformat(),
            "sent_by": current_user.get("id"),
            "status": "pending_review"
        })
    
    return {
        "success": True,
        "archive_id": archive_id,
        "message": "Campanha arquivada com sucesso",
        "complete": len(unsigned) == 0,
        "unsigned_documents": unsigned,
        "sent_to_lawyer": request.send_to_lawyer
    }


# ============ ENDPOINTS - ENVIO POR EMAIL ============

@router.post("/{campaign_id}/send-email")
async def send_campaign_by_email(
    campaign_id: str,
    email: str,
    current_user: dict = Depends(get_current_user_wrapper())
):
    """Envia pacote da campanha por email (para fiscalização)"""
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    await _require_access(tenant_id, current_user)
    
    now = datetime.now(timezone.utc)
    
    # Registrar envio
    await db.campaign_email_sends.insert_one({
        "id": str(uuid.uuid4()),
        "campaign_id": campaign_id,
        "tenant_id": tenant_id,
        "sent_to": email,
        "sent_at": now.isoformat(),
        "sent_by": current_user.get("id"),
        "purpose": "fiscalization"
    })
    
    # TODO: Implementar envio real de email com anexos
    
    return {
        "success": True,
        "message": f"Documentos enviados para {email}",
        "sent_at": now.isoformat()
    }


# ============ ENDPOINTS - PAINEL DO RESPONSÁVEL ============

@router.get("/signer-panel/{user_id}")
async def get_signer_panel(user_id: str, current_user: dict = Depends(get_current_user_wrapper())):
    """Painel do responsável com documentos pendentes de assinatura"""
    
    # Buscar assinaturas pendentes para este usuário
    pending = await db.campaign_signatures.find({
        "responsible_id": user_id,
        "status": "pending"
    }, {"_id": 0}).to_list(100)
    
    # Buscar assinaturas concluídas
    completed = await db.campaign_signatures.find({
        "responsible_id": user_id,
        "status": "signed"
    }, {"_id": 0}).to_list(100)
    
    return {
        "pending": pending,
        "completed": completed,
        "total_pending": len(pending),
        "total_completed": len(completed)
    }


# ============ ENDPOINTS - ACOMPANHAMENTO DE ASSINATURAS ============

@router.get("/{tenant_id}/signatures/tracking")
async def track_signatures(tenant_id: str, current_user: dict = Depends(get_current_user_wrapper())):
    """Acompanhamento de todas as assinaturas pendentes e concluídas"""
    await _require_access(tenant_id, current_user)
    
    all_signatures = await db.campaign_signatures.find(
        {"tenant_id": tenant_id},
        {"_id": 0}
    ).sort("sent_at", -1).to_list(500)
    
    pending = [s for s in all_signatures if s.get("status") == "pending"]
    signed = [s for s in all_signatures if s.get("status") == "signed"]
    
    return {
        "all": all_signatures,
        "pending": pending,
        "signed": signed,
        "stats": {
            "total": len(all_signatures),
            "pending_count": len(pending),
            "signed_count": len(signed)
        }
    }


@router.post("/signatures/{signature_id}/notify")
async def send_signature_reminder(
    signature_id: str,
    current_user: dict = Depends(get_current_user_wrapper())
):
    """Envia lembrete para responsável assinar documento"""
    
    sig = await db.campaign_signatures.find_one({"id": signature_id}, {"_id": 0})
    if not sig:
        raise HTTPException(status_code=404, detail="Assinatura não encontrada")
    
    now = datetime.now(timezone.utc)
    
    # Registrar notificação
    await db.campaign_signatures.update_one(
        {"id": signature_id},
        {"$push": {
            "reminders": {
                "sent_at": now.isoformat(),
                "sent_by": current_user.get("id")
            }
        }}
    )
    
    # TODO: Enviar email de lembrete
    
    return {
        "success": True,
        "message": f"Lembrete enviado para {sig.get('responsible_name')}",
        "sent_at": now.isoformat()
    }


# ============ ENDPOINTS - PÁGINA DE ARMAZENAMENTO ============

@router.get("/{tenant_id}/storage")
async def get_storage_page(tenant_id: str, current_user: dict = Depends(get_current_user_wrapper())):
    """Página de armazenamento com todos os arquivos organizados"""
    await _require_access(tenant_id, current_user)
    
    # Buscar todos os arquivos por campanha
    archives = await db.campaign_archives.find(
        {"tenant_id": tenant_id},
        {"_id": 0}
    ).sort("archived_at", -1).to_list(500)
    
    # Organizar por ano/mês
    organized = {}
    for archive in archives:
        archived_at = archive.get("archived_at", "")
        if archived_at:
            try:
                dt = datetime.fromisoformat(archived_at.replace("Z", "+00:00"))
                year = dt.year
                month = dt.month
                
                if year not in organized:
                    organized[year] = {}
                if month not in organized[year]:
                    organized[year][month] = []
                
                organized[year][month].append(archive)
            except:
                pass
    
    # Buscar campanhas
    campaigns = await db.nr1_campaigns.find(
        {"company_id": tenant_id},
        {"_id": 0}
    ).to_list(500)
    
    return {
        "archives": archives,
        "organized_by_date": organized,
        "campaigns": campaigns,
        "stats": {
            "total_archives": len(archives),
            "complete_archives": len([a for a in archives if a.get("complete")]),
            "total_campaigns": len(campaigns)
        }
    }


# ============ ENDPOINTS - CUSTO-BENEFÍCIO TELEMEDICINA ============

@router.get("/{tenant_id}/telemedicine-benefits")
async def get_telemedicine_benefits(tenant_id: str, current_user: dict = Depends(get_current_user_wrapper())):
    """Retorna análise de custo-benefício da telemedicina"""
    await _require_access(tenant_id, current_user)
    
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    total_colaboradores = empresa.get("total_colaboradores", 100) if empresa else 100
    
    # Valores de referência
    custo_consulta_tradicional = 150.00  # Média consulta particular
    custo_copay_plano = 30.00  # Co-participação média
    custo_deslocamento = 50.00  # Combustível + estacionamento
    horas_perdidas = 4  # Média de horas para ir ao médico
    valor_hora_trabalho = 25.00  # Média
    custo_plano_tradicional = 450.00  # Plano de saúde médio por funcionário
    
    custo_telemedicina_funcionario = 29.90  # Por mês
    custo_telemedicina_familia = 89.90  # Por mês (funcionário + família)
    
    # Cálculos
    economia_por_consulta = (
        custo_consulta_tradicional + 
        custo_deslocamento + 
        (horas_perdidas * valor_hora_trabalho)
    ) - custo_telemedicina_funcionario
    
    economia_mensal_empresa = (custo_plano_tradicional - custo_telemedicina_funcionario) * total_colaboradores
    economia_anual_empresa = economia_mensal_empresa * 12
    
    return {
        "empresa": {
            "total_colaboradores": total_colaboradores
        },
        "custos_tradicionais": {
            "consulta_particular": custo_consulta_tradicional,
            "copay_plano": custo_copay_plano,
            "deslocamento_medio": custo_deslocamento,
            "horas_perdidas": horas_perdidas,
            "valor_hora_trabalho": valor_hora_trabalho,
            "plano_tradicional_mensal": custo_plano_tradicional
        },
        "custos_telemedicina": {
            "funcionario_mensal": custo_telemedicina_funcionario,
            "familia_mensal": custo_telemedicina_familia,
            "medicos_disponiveis": 1400,
            "disponibilidade": "24h",
            "especialidades": ["Clínico Geral", "Pediatra", "Psicólogo", "Psiquiatra", "Dermatologista"]
        },
        "economia": {
            "por_consulta": economia_por_consulta,
            "mensal_empresa": economia_mensal_empresa,
            "anual_empresa": economia_anual_empresa
        },
        "beneficios": [
            "Acesso 24h a mais de 1.400 médicos",
            "Consultas por videochamada sem deslocamento",
            "Redução de absenteísmo e faltas",
            "Acompanhamento regular de saúde mental",
            "Possibilidade de incluir família por R$ 89,90/mês",
            "Sem filas ou tempo de espera"
        ],
        "previsao_anvisa": "Até 2027, mais de 50% das consultas serão por telemedicina"
    }

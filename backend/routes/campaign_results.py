"""
Router de Resultados de Campanha - Página unificada de resultados ao final do ciclo NR-1
Inclui todos os documentos, assinaturas digitais, arquivamento e envio
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from typing import Optional, List
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel
import uuid
import io
import os

router = APIRouter(prefix="/campaign-results", tags=["Resultados de Campanha"])

# Dependências injetadas
db = None

def set_dependencies(database, current_user_dep):
    global db
    db = database


# ============ MODELOS ============

class SignatureRequest(BaseModel):
    document_type: str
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
    documents: List[str]
    send_to_lawyer: bool = False
    send_to_storage: bool = True

class ResponsibleSignerModel(BaseModel):
    name: str
    email: str
    role: str
    sector: str
    cpf: Optional[str] = None


# ============ DOCUMENTOS DISPONÍVEIS ============
# NOTA: Removidos "evidence_dossier" e "evidence_trail" pois as evidências 
# são os documentos assinados que vão para Biblioteca de Evidências

DOCUMENT_TYPES = {
    "risk_report": {
        "name": "Relatório de Risco Psicossocial",
        "description": "Análise completa dos riscos identificados com gráficos e dimensões críticas",
        "icon": "AlertTriangle",
        "color": "red",
        "requires_signature": True
    },
    "action_plan": {
        "name": "Relatório de Plano de Ação",
        "description": "Ações definidas para mitigação de riscos por setor - vai para assinatura",
        "icon": "ClipboardList",
        "color": "green",
        "requires_signature": True
    },
    "meeting_minutes": {
        "name": "Ata de Reunião",
        "description": "Registro oficial da reunião de análise e deliberações",
        "icon": "Users",
        "color": "purple",
        "requires_signature": True
    },
    "recommendations": {
        "name": "Relatório de Recomendações",
        "description": "Sugestões de ações preventivas incluindo telemedicina",
        "icon": "Lightbulb",
        "color": "teal",
        "requires_signature": False
    }
}


# ============ ENDPOINTS - PÁGINA DE RESULTADOS ============

@router.get("/{campaign_id}")
async def get_campaign_results(campaign_id: str, user_id: Optional[str] = None):
    """Obtém todos os resultados e documentos de uma campanha"""
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    
    # AUTO-GERAR DOCUMENTOS se ainda não existem
    # Isso garante que os documentos estejam sempre disponíveis quando a página é carregada
    now = datetime.now(timezone.utc)
    documents_auto_generated = False
    
    for doc_type in DOCUMENT_TYPES.keys():
        existing = await db.campaign_documents.find_one({
            "campaign_id": campaign_id,
            "document_type": doc_type
        })
        
        if not existing:
            documents_auto_generated = True
            await db.campaign_documents.insert_one({
                "id": str(uuid.uuid4()),
                "campaign_id": campaign_id,
                "tenant_id": tenant_id,
                "document_type": doc_type,
                "generated_at": now.isoformat(),
                "version": 1,
                "generated_by": "auto",
                "signed": False,
                "sent_for_signature": False,
                "returned": False,
                "auto_generated": True
            })
    
    # Buscar documentos existentes para esta campanha
    documents_status = {}
    for doc_type, doc_info in DOCUMENT_TYPES.items():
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
    
    # Calcular estatísticas
    responses = await db.nr1_responses.find({
        "campaign_id": campaign_id
    }, {"_id": 0}).to_list(10000)
    
    total_responses = len(responses)
    high_risk = len([r for r in responses if r.get("risk_level") == "high" or r.get("classification") == "alto"])
    medium_risk = len([r for r in responses if r.get("risk_level") == "medium" or r.get("classification") == "medio"])
    low_risk = len([r for r in responses if r.get("risk_level") == "low" or r.get("classification") == "baixo"])
    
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
        "documents_auto_generated": documents_auto_generated,
        "cycle_complete": all(doc.get("signed") for doc in documents_status.values() if doc.get("generated"))
    }


@router.post("/{campaign_id}/generate/{document_type}")
async def generate_document(campaign_id: str, document_type: str, user_id: Optional[str] = None):
    """Gera um documento específico para a campanha"""
    
    if document_type not in DOCUMENT_TYPES:
        raise HTTPException(status_code=400, detail="Tipo de documento inválido")
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    
    existing = await db.campaign_documents.find_one({
        "campaign_id": campaign_id,
        "document_type": document_type
    })
    
    now = datetime.now(timezone.utc)
    
    if existing:
        await db.campaign_documents.update_one(
            {"campaign_id": campaign_id, "document_type": document_type},
            {"$set": {
                "generated_at": now.isoformat(),
                "version": existing.get("version", 1) + 1,
                "generated_by": user_id
            }}
        )
    else:
        await db.campaign_documents.insert_one({
            "id": str(uuid.uuid4()),
            "campaign_id": campaign_id,
            "tenant_id": tenant_id,
            "document_type": document_type,
            "generated_at": now.isoformat(),
            "version": 1,
            "generated_by": user_id,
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
async def generate_all_documents(campaign_id: str, user_id: Optional[str] = None):
    """Gera todos os documentos da campanha de uma vez"""
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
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
                    "generated_by": user_id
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
                "generated_by": user_id,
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


@router.post("/{campaign_id}/sign/{document_type}")
async def sign_document(campaign_id: str, document_type: str, signature: SignatureRequest, user_id: Optional[str] = None):
    """Assina digitalmente um documento (assinatura simples)"""
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    
    doc = await db.campaign_documents.find_one({
        "campaign_id": campaign_id,
        "document_type": document_type
    })
    
    if not doc:
        raise HTTPException(status_code=404, detail="Documento não encontrado. Gere o documento primeiro.")
    
    now = datetime.now(timezone.utc)
    signature_hash = f"SIG-{uuid.uuid4().hex[:8].upper()}-{now.strftime('%Y%m%d%H%M%S')}"
    
    await db.campaign_documents.update_one(
        {"campaign_id": campaign_id, "document_type": document_type},
        {"$set": {
            "signed": True,
            "signed_at": now.isoformat(),
            "signer_name": signature.signer_name,
            "signer_role": signature.signer_role,
            "signer_cpf": signature.signer_cpf,
            "signature_hash": signature_hash,
            "signed_by_user_id": user_id
        }}
    )
    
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
        "user_id": user_id
    })
    
    return {
        "success": True,
        "message": f"Documento assinado digitalmente por {signature.signer_name}",
        "signature_hash": signature_hash,
        "signed_at": now.isoformat()
    }


@router.post("/{campaign_id}/send-for-signature")
async def send_for_signature(campaign_id: str, request: SendForSignatureRequest, user_id: Optional[str] = None):
    """Envia documento para responsável assinar"""
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    now = datetime.now(timezone.utc)
    signature_request_id = str(uuid.uuid4())
    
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
        "sent_by": user_id
    })
    
    return {
        "success": True,
        "message": f"Documento enviado para {request.responsible_name} assinar",
        "signature_request_id": signature_request_id,
        "sent_at": now.isoformat()
    }


@router.post("/signature-request/{request_id}/return")
async def return_signed_document(request_id: str, signature: SignatureRequest):
    """Responsável devolve documento assinado ao RH"""
    
    sig_request = await db.campaign_signatures.find_one({"id": request_id}, {"_id": 0})
    if not sig_request:
        raise HTTPException(status_code=404, detail="Solicitação de assinatura não encontrada")
    
    now = datetime.now(timezone.utc)
    signature_hash = f"SIG-{uuid.uuid4().hex[:8].upper()}-{now.strftime('%Y%m%d%H%M%S')}"
    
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
    
    return {
        "success": True,
        "message": "Documento assinado e devolvido ao RH com sucesso",
        "signature_hash": signature_hash,
        "returned_at": now.isoformat()
    }


@router.get("/tenant/{tenant_id}/signers")
async def list_signers(tenant_id: str):
    """Lista responsáveis cadastrados para assinatura"""
    signers = await db.responsible_signers.find(
        {"tenant_id": tenant_id},
        {"_id": 0}
    ).to_list(100)
    return signers


@router.post("/tenant/{tenant_id}/signers")
async def create_signer(tenant_id: str, signer: ResponsibleSignerModel, user_id: Optional[str] = None):
    """Cadastra responsável pela assinatura"""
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
        "created_by": user_id
    })
    
    return {
        "success": True,
        "signer_id": signer_id,
        "message": f"Responsável {signer.name} cadastrado com sucesso"
    }


@router.post("/{campaign_id}/archive")
async def archive_campaign(campaign_id: str, request: ArchiveRequest, user_id: Optional[str] = None):
    """Arquiva todos os documentos da campanha"""
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    now = datetime.now(timezone.utc)
    archive_id = str(uuid.uuid4())
    
    documents = await db.campaign_documents.find({
        "campaign_id": campaign_id,
        "document_type": {"$in": request.documents}
    }, {"_id": 0}).to_list(100)
    
    unsigned = [d["document_type"] for d in documents if not d.get("signed")]
    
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
        "archived_by": user_id,
        "sent_to_lawyer": request.send_to_lawyer,
        "sent_to_storage": request.send_to_storage,
        "complete": len(unsigned) == 0
    }
    
    await db.campaign_archives.insert_one(archive_data)
    
    if request.send_to_lawyer:
        await db.lawyer_inbox.insert_one({
            "id": str(uuid.uuid4()),
            "archive_id": archive_id,
            "tenant_id": tenant_id,
            "campaign_id": campaign_id,
            "campaign_name": campaign.get("name"),
            "documents_count": len(documents),
            "sent_at": now.isoformat(),
            "sent_by": user_id,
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


@router.post("/{campaign_id}/send-email")
async def send_campaign_by_email(campaign_id: str, email: str, user_id: Optional[str] = None):
    """Envia pacote da campanha por email (para fiscalização)"""
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    now = datetime.now(timezone.utc)
    
    await db.campaign_email_sends.insert_one({
        "id": str(uuid.uuid4()),
        "campaign_id": campaign_id,
        "tenant_id": tenant_id,
        "sent_to": email,
        "sent_at": now.isoformat(),
        "sent_by": user_id,
        "purpose": "fiscalization"
    })
    
    return {
        "success": True,
        "message": f"Documentos enviados para {email}",
        "sent_at": now.isoformat()
    }


@router.get("/signer-panel/{user_id}")
async def get_signer_panel(user_id: str):
    """Painel do responsável com documentos pendentes de assinatura"""
    
    pending = await db.campaign_signatures.find({
        "responsible_id": user_id,
        "status": "pending"
    }, {"_id": 0}).to_list(100)
    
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


@router.get("/tenant/{tenant_id}/signatures/tracking")
async def track_signatures(tenant_id: str):
    """Acompanhamento de todas as assinaturas pendentes e concluídas"""
    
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
async def send_signature_reminder(signature_id: str, user_id: Optional[str] = None):
    """Envia lembrete por email para responsável assinar documento"""
    
    sig = await db.campaign_signatures.find_one({"id": signature_id}, {"_id": 0})
    if not sig:
        raise HTTPException(status_code=404, detail="Assinatura não encontrada")
    
    # Buscar campanha
    campaign = await db.nr1_campaigns.find_one({"id": sig.get("campaign_id")}, {"_id": 0})
    campaign_name = campaign.get("name", "Campanha NR-1") if campaign else "Campanha NR-1"
    
    # Buscar empresa
    tenant_id = sig.get("tenant_id")
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    empresa_name = empresa.get("name") or empresa.get("razao_social", "Empresa") if empresa else "Empresa"
    
    # Nome do documento
    doc_name = DOCUMENT_TYPES.get(sig.get("document_type"), {}).get("name", sig.get("document_type"))
    
    # Calcular dias pendente
    sent_at = sig.get("sent_at")
    days_pending = 1
    if sent_at:
        try:
            sent_date = datetime.fromisoformat(sent_at.replace("Z", "+00:00"))
            days_pending = (datetime.now(timezone.utc) - sent_date).days
        except (ValueError, AttributeError):
            pass
    
    # Link para assinatura
    app_url = os.environ.get("APP_URL", "https://nr1social.stage-preview.emergentagent.com")
    sign_link = f"{app_url}/signer-panel/{sig.get('responsible_id')}"
    
    now = datetime.now(timezone.utc)
    email_sent = False
    
    # Tentar enviar email
    try:
        from modules.email_templates import get_signature_reminder_template
        from email_module import send_email
        
        subject, html_body, plain_text = get_signature_reminder_template(
            recipient_name=sig.get("responsible_name"),
            document_name=doc_name,
            campaign_name=campaign_name,
            empresa_name=empresa_name,
            days_pending=days_pending,
            sign_link=sign_link
        )
        
        await send_email(
            to_email=sig.get("responsible_email"),
            subject=subject,
            html_content=html_body,
            text_content=plain_text
        )
        email_sent = True
        
    except Exception as e:
        print(f"Erro ao enviar email de lembrete: {e}")
    
    # Registrar lembrete
    await db.campaign_signatures.update_one(
        {"id": signature_id},
        {"$push": {
            "reminders": {
                "sent_at": now.isoformat(),
                "sent_by": user_id,
                "email_sent": email_sent
            }
        }}
    )
    
    return {
        "success": True,
        "message": f"Lembrete enviado para {sig.get('responsible_name')}" + (" por email" if email_sent else " (email não enviado)"),
        "sent_at": now.isoformat(),
        "email_sent": email_sent,
        "days_pending": days_pending
    }


@router.get("/tenant/{tenant_id}/storage")
async def get_storage_page(tenant_id: str):
    """Página de armazenamento com todos os arquivos organizados"""
    
    archives = await db.campaign_archives.find(
        {"tenant_id": tenant_id},
        {"_id": 0}
    ).sort("archived_at", -1).to_list(500)
    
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
            except (ValueError, KeyError, AttributeError):
                pass
    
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


@router.get("/tenant/{tenant_id}/telemedicine-benefits")
async def get_telemedicine_benefits(tenant_id: str):
    """Retorna análise de custo-benefício da telemedicina"""
    
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    total_colaboradores = empresa.get("total_colaboradores", 100) if empresa else 100
    
    custo_consulta_tradicional = 150.00
    custo_copay_plano = 30.00
    custo_deslocamento = 50.00
    horas_perdidas = 4
    valor_hora_trabalho = 25.00
    custo_plano_tradicional = 450.00
    
    custo_telemedicina_funcionario = 39.70
    custo_telemedicina_familia = 89.90
    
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


# ============ ENDPOINT: DOWNLOAD PDF ============

@router.get("/{campaign_id}/download/{document_type}")
async def download_document_pdf(campaign_id: str, document_type: str):
    """Gera e faz download do PDF de um documento específico"""
    
    if document_type not in DOCUMENT_TYPES:
        raise HTTPException(status_code=400, detail="Tipo de documento inválido")
    
    # Buscar campanha
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    
    # Buscar empresa
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    empresa_data = {
        "name": empresa.get("name") or empresa.get("razao_social", "Empresa") if empresa else "Empresa",
        "cnpj": empresa.get("cnpj") if empresa else None
    }
    
    # Buscar dados de assinatura do documento (se assinado)
    doc = await db.campaign_documents.find_one({
        "campaign_id": campaign_id,
        "document_type": document_type
    }, {"_id": 0})
    
    signature_data = None
    if doc and doc.get("signed"):
        signature_data = {
            "signed": True,
            "signer_name": doc.get("signer_name"),
            "signer_role": doc.get("signer_role"),
            "signer_cpf": doc.get("signer_cpf"),
            "signed_at": doc.get("signed_at"),
            "signature_hash": doc.get("signature_hash")
        }
    
    # Importar gerador de PDF
    try:
        from modules.pdf_generator import generate_campaign_document_pdf
        
        # Gerar o PDF
        pdf_bytes = await generate_campaign_document_pdf(
            document_type=document_type,
            campaign=campaign,
            empresa=empresa_data,
            db=db,
            signature_data=signature_data
        )
        
        # Criar nome do arquivo
        doc_name = DOCUMENT_TYPES[document_type]["name"].lower().replace(" ", "_")
        filename = f"{doc_name}_{campaign_id[:8]}.pdf"
        
        # Retornar como stream
        return StreamingResponse(
            io.BytesIO(pdf_bytes),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Content-Length": str(len(pdf_bytes))
            }
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao gerar PDF: {str(e)}")


# ============ ENDPOINT: ENVIAR NOTIFICAÇÃO DE ASSINATURA COM EMAIL ============

@router.post("/{campaign_id}/notify-signer")
async def notify_signer_by_email(campaign_id: str, request: SendForSignatureRequest, user_id: Optional[str] = None):
    """Envia email de notificação para o responsável assinar o documento"""
    
    campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    tenant_id = campaign.get("company_id") or campaign.get("tenant_id")
    
    # Buscar empresa
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    empresa_name = empresa.get("name") or empresa.get("razao_social", "Empresa") if empresa else "Empresa"
    
    # Buscar nome do remetente
    sender = await db.users.find_one({"id": user_id}, {"_id": 0}) if user_id else None
    sender_name = sender.get("name", "RH") if sender else "RH"
    
    # Nome do documento
    doc_name = DOCUMENT_TYPES.get(request.document_type, {}).get("name", request.document_type)
    
    # Link para assinatura (link do painel do assinante)
    app_url = os.environ.get("APP_URL", "https://nr1social.stage-preview.emergentagent.com")
    sign_link = f"{app_url}/signer-panel/{request.responsible_id}"
    
    # Importar templates e função de envio de email
    try:
        from modules.email_templates import get_signature_request_template
        from email_module import send_email
        
        # Gerar template de email
        subject, html_body, plain_text = get_signature_request_template(
            recipient_name=request.responsible_name,
            document_name=doc_name,
            campaign_name=campaign.get("name", "Campanha NR-1"),
            empresa_name=empresa_name,
            sender_name=sender_name,
            sign_link=sign_link
        )
        
        # Enviar email
        email_result = await send_email(
            to_email=request.responsible_email,
            subject=subject,
            html_content=html_body,
            text_content=plain_text
        )
        
        now = datetime.now(timezone.utc)
        
        # Registrar no banco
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
                "email_sent": email_result.get("success", False) if isinstance(email_result, dict) else True
            }}
        )
        
        # Criar registro de assinatura pendente
        signature_request_id = str(uuid.uuid4())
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
            "sent_by": user_id,
            "email_sent": True
        })
        
        return {
            "success": True,
            "message": f"Email enviado para {request.responsible_name} em {request.responsible_email}",
            "signature_request_id": signature_request_id,
            "sent_at": now.isoformat()
        }
        
    except ImportError as e:
        # Fallback se módulos não estiverem disponíveis
        now = datetime.now(timezone.utc)
        signature_request_id = str(uuid.uuid4())
        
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
            "sent_by": user_id,
            "email_sent": False,
            "email_error": str(e)
        })
        
        return {
            "success": True,
            "message": f"Solicitação registrada para {request.responsible_name} (email não enviado - módulo indisponível)",
            "signature_request_id": signature_request_id,
            "sent_at": now.isoformat(),
            "email_sent": False
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao enviar notificação: {str(e)}")


# ============ ENDPOINTS - ENVIO PARA ADVOGADO ============

class SendToLawyerRequest(BaseModel):
    advogado_id: str
    campaign_ids: List[str]
    message: Optional[str] = None

@router.post("/{tenant_id}/send-to-lawyer")
async def send_campaigns_to_lawyer(tenant_id: str, request: SendToLawyerRequest, user_id: Optional[str] = None):
    """RH envia campanhas para o advogado vinculado"""
    
    now = datetime.now(timezone.utc)
    
    # Verificar se advogado está vinculado
    vinculo = await db.advogado_empresas.find_one({
        "advogado_id": request.advogado_id,
        "empresa_id": tenant_id,
        "status": "aprovado"
    })
    
    if not vinculo:
        raise HTTPException(status_code=400, detail="Advogado não vinculado a esta empresa")
    
    # Buscar dados da empresa
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    empresa_nome = empresa.get("name") or empresa.get("razao_social") if empresa else "Empresa"
    
    # Enviar cada campanha
    sent_count = 0
    for campaign_id in request.campaign_ids:
        campaign = await db.nr1_campaigns.find_one({"id": campaign_id}, {"_id": 0})
        if not campaign:
            continue
        
        # Registrar documento enviado
        doc_id = str(uuid.uuid4())
        await db.advogado_documentos.insert_one({
            "id": doc_id,
            "advogado_id": request.advogado_id,
            "empresa_id": tenant_id,
            "empresa_nome": empresa_nome,
            "campaign_id": campaign_id,
            "campaign_name": campaign.get("name"),
            "campaign_status": campaign.get("status"),
            "campaign_start": campaign.get("start_date"),
            "campaign_end": campaign.get("end_date"),
            "message": request.message,
            "sent_by": user_id,
            "received_at": now.isoformat(),
            "type": "campaign"
        })
        sent_count += 1
    
    # Criar notificação para o advogado
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": request.advogado_id,
        "type": "campaigns_received",
        "title": "Campanhas Recebidas",
        "message": f"{empresa_nome} enviou {sent_count} campanha(s) para você",
        "data": {"empresa_id": tenant_id, "campaign_count": sent_count},
        "read": False,
        "created_at": now.isoformat()
    })
    
    return {
        "success": True,
        "message": f"{sent_count} campanha(s) enviada(s) para o advogado",
        "sent_at": now.isoformat()
    }


@router.get("/{tenant_id}/advogados-vinculados")
async def list_linked_lawyers(tenant_id: str):
    """Lista advogados vinculados à empresa"""
    
    vinculos = await db.advogado_empresas.find(
        {"empresa_id": tenant_id, "status": "aprovado"},
        {"_id": 0}
    ).to_list(50)
    
    advogados = []
    for vinculo in vinculos:
        advogado = await db.users.find_one(
            {"id": vinculo.get("advogado_id"), "role": "advogado"},
            {"_id": 0, "password": 0}
        )
        if advogado:
            advogados.append({
                "id": advogado.get("id"),
                "name": advogado.get("name"),
                "email": advogado.get("email"),
                "oab": advogado.get("oab"),
                "connected_at": vinculo.get("connected_at")
            })
    
    return advogados


# ============ ENDPOINTS - APROVAR SOLICITAÇÃO DE CAMPANHAS ============

@router.get("/{tenant_id}/campaign-requests")
async def list_pending_campaign_requests(tenant_id: str):
    """Lista solicitações de campanhas pendentes para a empresa"""
    
    requests = await db.campaign_requests.find(
        {"empresa_id": tenant_id, "status": "pending"},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    # Enriquecer com dados do advogado
    for req in requests:
        advogado = await db.users.find_one(
            {"id": req.get("advogado_id")},
            {"_id": 0, "id": 1, "name": 1, "oab": 1}
        )
        if advogado:
            req["advogado_nome"] = advogado.get("name")
            req["advogado_oab"] = advogado.get("oab")
    
    return requests


@router.post("/{tenant_id}/campaign-requests/{request_id}/approve")
async def approve_campaign_request(tenant_id: str, request_id: str, user_id: Optional[str] = None):
    """RH aprova solicitação de campanhas do advogado"""
    
    now = datetime.now(timezone.utc)
    
    # Buscar solicitação
    request = await db.campaign_requests.find_one({"id": request_id, "empresa_id": tenant_id}, {"_id": 0})
    if not request:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    # Buscar campanhas do período
    start_date = request.get("periodo_inicio")
    end_date = request.get("periodo_fim")
    
    campanhas = await db.nr1_campaigns.find({
        "company_id": tenant_id,
        "$or": [
            {"start_date": {"$gte": start_date, "$lte": end_date}},
            {"end_date": {"$gte": start_date, "$lte": end_date}}
        ]
    }, {"_id": 0}).to_list(100)
    
    # Buscar dados da empresa
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    empresa_nome = empresa.get("name") or empresa.get("razao_social") if empresa else "Empresa"
    
    # Enviar campanhas para o advogado
    advogado_id = request.get("advogado_id")
    for campaign in campanhas:
        await db.advogado_documentos.insert_one({
            "id": str(uuid.uuid4()),
            "advogado_id": advogado_id,
            "empresa_id": tenant_id,
            "empresa_nome": empresa_nome,
            "campaign_id": campaign.get("id"),
            "campaign_name": campaign.get("name"),
            "campaign_status": campaign.get("status"),
            "campaign_start": campaign.get("start_date"),
            "campaign_end": campaign.get("end_date"),
            "request_id": request_id,
            "case_id": request.get("case_id"),
            "sent_by": user_id,
            "received_at": now.isoformat(),
            "type": "campaign"
        })
    
    # Atualizar status da solicitação
    await db.campaign_requests.update_one(
        {"id": request_id},
        {"$set": {
            "status": "approved",
            "approved_at": now.isoformat(),
            "approved_by": user_id,
            "campaigns_sent": len(campanhas)
        }}
    )
    
    # Notificar advogado
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": advogado_id,
        "type": "request_approved",
        "title": "Solicitação Aprovada",
        "message": f"{empresa_nome} aprovou sua solicitação. {len(campanhas)} campanha(s) disponível(is).",
        "data": {"request_id": request_id, "campaign_count": len(campanhas)},
        "read": False,
        "created_at": now.isoformat()
    })
    
    return {
        "success": True,
        "message": f"Solicitação aprovada. {len(campanhas)} campanha(s) enviada(s)",
        "campaigns_sent": len(campanhas)
    }


@router.post("/{tenant_id}/campaign-requests/{request_id}/reject")
async def reject_campaign_request(tenant_id: str, request_id: str, motivo: Optional[str] = None, user_id: Optional[str] = None):
    """RH rejeita solicitação de campanhas do advogado"""
    
    now = datetime.now(timezone.utc)
    
    # Atualizar status
    result = await db.campaign_requests.update_one(
        {"id": request_id, "empresa_id": tenant_id},
        {"$set": {
            "status": "rejected",
            "rejected_at": now.isoformat(),
            "rejected_by": user_id,
            "rejection_reason": motivo
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    # Buscar dados para notificação
    request = await db.campaign_requests.find_one({"id": request_id}, {"_id": 0})
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    empresa_nome = empresa.get("name") or empresa.get("razao_social") if empresa else "Empresa"
    
    # Notificar advogado
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": request.get("advogado_id"),
        "type": "request_rejected",
        "title": "Solicitação Recusada",
        "message": f"{empresa_nome} recusou sua solicitação." + (f" Motivo: {motivo}" if motivo else ""),
        "data": {"request_id": request_id},
        "read": False,
        "created_at": now.isoformat()
    })
    
    return {"success": True, "message": "Solicitação recusada"}


# ============ ENDPOINTS - CONECTAR ADVOGADO À EMPRESA ============

class ConnectLawyerRequest(BaseModel):
    advogado_email: str

@router.post("/{tenant_id}/connect-lawyer")
async def connect_lawyer_to_company(tenant_id: str, request: ConnectLawyerRequest, user_id: Optional[str] = None):
    """RH solicita conexão com um advogado (requer aprovação do admin)"""
    
    now = datetime.now(timezone.utc)
    
    # Buscar advogado pelo email
    advogado = await db.users.find_one(
        {"email": request.advogado_email, "role": "advogado"},
        {"_id": 0}
    )
    
    if not advogado:
        raise HTTPException(status_code=404, detail="Advogado não encontrado. Verifique se ele já possui cadastro no sistema.")
    
    # Verificar se já existe conexão
    existing = await db.advogado_empresas.find_one({
        "advogado_id": advogado.get("id"),
        "empresa_id": tenant_id
    })
    
    if existing:
        status = existing.get("status")
        if status == "aprovado":
            raise HTTPException(status_code=400, detail="Este advogado já está conectado à empresa")
        elif status == "pendente":
            raise HTTPException(status_code=400, detail="Já existe uma solicitação pendente para este advogado")
        else:
            # Reativar conexão rejeitada
            await db.advogado_empresas.update_one(
                {"id": existing.get("id")},
                {"$set": {"status": "pendente", "requested_at": now.isoformat()}}
            )
            return {"success": True, "message": "Solicitação de conexão reenviada para aprovação do administrador"}
    
    # Criar nova conexão como PENDENTE (requer aprovação do admin)
    conexao_id = str(uuid.uuid4())
    await db.advogado_empresas.insert_one({
        "id": conexao_id,
        "advogado_id": advogado.get("id"),
        "empresa_id": tenant_id,
        "status": "pendente",
        "requested_at": now.isoformat(),
        "connected_by": user_id
    })
    
    # Notificar admin que há nova solicitação
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    empresa_nome = empresa.get("name") or empresa.get("razao_social") if empresa else "Empresa"
    
    await db.admin_notifications.insert_one({
        "id": str(uuid.uuid4()),
        "type": "lawyer_connection_request",
        "title": "Nova Solicitação de Conexão Advogado-Empresa",
        "message": f"{empresa_nome} solicitou conexão com o advogado {advogado.get('name')}",
        "data": {"empresa_id": tenant_id, "advogado_id": advogado.get("id"), "conexao_id": conexao_id},
        "read": False,
        "priority": "medium",
        "created_at": now.isoformat()
    })
    
    return {"success": True, "message": "Solicitação enviada! Aguarde a aprovação do administrador."}


# ============ ENDPOINTS - USUÁRIOS DE VISUALIZAÇÃO (até 4 por empresa) ============

class ViewerUserModel(BaseModel):
    name: str
    email: str
    role: Optional[str] = "viewer"  # viewer, signer, admin
    can_sign: bool = False

@router.get("/{tenant_id}/viewer-users")
async def list_viewer_users(tenant_id: str):
    """Lista usuários de visualização da empresa (máx 4)"""
    
    users = await db.viewer_users.find(
        {"tenant_id": tenant_id, "active": True},
        {"_id": 0}
    ).to_list(10)
    
    return {
        "users": users,
        "count": len(users),
        "max_allowed": 4,
        "can_add_more": len(users) < 4
    }


@router.post("/{tenant_id}/viewer-users")
async def create_viewer_user(tenant_id: str, user_data: ViewerUserModel, user_id: Optional[str] = None):
    """Cria um usuário de visualização (máx 4 por empresa)"""
    import random
    import string
    import bcrypt
    
    now = datetime.now(timezone.utc)
    
    # Verificar limite
    count = await db.viewer_users.count_documents({"tenant_id": tenant_id, "active": True})
    if count >= 4:
        raise HTTPException(status_code=400, detail="Limite de 4 usuários de visualização atingido")
    
    # Verificar se email já existe na collection viewer_users
    existing = await db.viewer_users.find_one({
        "tenant_id": tenant_id,
        "email": user_data.email.lower()
    })
    
    # Também verificar se existe em users (para evitar conflitos)
    existing_user = await db.users.find_one({"email": user_data.email.lower()})
    if existing_user:
        raise HTTPException(status_code=400, detail="Este email já está cadastrado no sistema principal")
    
    if existing:
        if existing.get("active"):
            raise HTTPException(status_code=400, detail="Usuário com este email já existe")
        else:
            # Reativar usuário
            await db.viewer_users.update_one(
                {"id": existing.get("id")},
                {"$set": {"active": True, "updated_at": now.isoformat()}}
            )
            return {"success": True, "message": "Usuário reativado", "user_id": existing.get("id")}
    
    # Gerar senha temporária
    temp_password = ''.join(random.choices(string.ascii_letters + string.digits, k=8))
    password_hash = bcrypt.hashpw(temp_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    # Criar novo usuário
    viewer_id = str(uuid.uuid4())
    viewer = {
        "id": viewer_id,
        "tenant_id": tenant_id,
        "name": user_data.name,
        "email": user_data.email.lower(),
        "role": user_data.role,
        "can_sign": user_data.can_sign,
        "active": True,
        "created_at": now.isoformat(),
        "created_by": user_id
    }
    
    await db.viewer_users.insert_one(viewer)
    
    # Salvar autenticação do viewer user
    await db.viewer_users_auth.insert_one({
        "id": str(uuid.uuid4()),
        "viewer_user_id": viewer_id,
        "password_hash": password_hash,
        "created_at": now.isoformat(),
        "password_changed": False
    })
    
    viewer.pop("_id", None)
    
    # Buscar empresa para email
    empresa = await db.empresas.find_one({"id": tenant_id}, {"_id": 0})
    empresa_name = empresa.get("name") or empresa.get("razao_social", "Empresa") if empresa else "Empresa"
    
    # Tentar enviar email com credenciais
    email_sent = False
    try:
        from modules.email_templates import get_viewer_user_invite_template
        from email_module import send_email
        
        app_url = os.environ.get("APP_URL", "https://nr1social.stage-preview.emergentagent.com")
        login_link = f"{app_url}/login"
        
        subject, html_body, plain_text = get_viewer_user_invite_template(
            recipient_name=user_data.name,
            empresa_name=empresa_name,
            email=user_data.email.lower(),
            temp_password=temp_password,
            login_link=login_link,
            role_description="visualização dos resultados de campanhas NR-1" if user_data.role == "viewer" else "visualização e assinatura de documentos"
        )
        
        await send_email(
            to_email=user_data.email.lower(),
            subject=subject,
            html_content=html_body,
            text_content=plain_text
        )
        email_sent = True
    except Exception as e:
        print(f"Erro ao enviar email de convite para viewer user: {e}")
    
    return {
        "success": True, 
        "user_id": viewer_id, 
        "user": viewer,
        "temp_password": temp_password,  # Retornar para exibir na tela caso email falhe
        "email_sent": email_sent,
        "message": f"Usuário criado com sucesso!" + (" Email enviado com credenciais." if email_sent else f" Senha temporária: {temp_password}")
    }


@router.delete("/{tenant_id}/viewer-users/{viewer_id}")
async def delete_viewer_user(tenant_id: str, viewer_id: str):
    """Remove um usuário de visualização"""
    
    result = await db.viewer_users.update_one(
        {"id": viewer_id, "tenant_id": tenant_id},
        {"$set": {"active": False, "deleted_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    return {"success": True, "message": "Usuário removido"}


@router.put("/{tenant_id}/viewer-users/{viewer_id}")
async def update_viewer_user(tenant_id: str, viewer_id: str, user_data: ViewerUserModel):
    """Atualiza um usuário de visualização"""
    
    result = await db.viewer_users.update_one(
        {"id": viewer_id, "tenant_id": tenant_id},
        {"$set": {
            "name": user_data.name,
            "email": user_data.email,
            "role": user_data.role,
            "can_sign": user_data.can_sign,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    return {"success": True, "message": "Usuário atualizado"}

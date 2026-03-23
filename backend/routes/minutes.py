"""
Digital Minutes Router - NR-1 SOCIAL
Endpoints para gerenciamento de atas digitais
"""
from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from datetime import datetime, timezone
import uuid

from models.meeting_models import (
    DigitalMinute, MinuteStatus, MinuteUpdate, ActionPlanItem,
    Participant, SignatureStatus, SignatureAudit, MeetingType
)

router = APIRouter(prefix="/minutes", tags=["Digital Minutes"])


async def generate_minute_prefill(db, meeting: dict) -> dict:
    """Gera dados pré-preenchidos para a ata"""
    company_id = meeting.get("company_id")
    sector_id = meeting.get("sector_id")
    
    prefill = {
        "meeting_id": meeting.get("id"),
        "meeting_type": meeting.get("meeting_type"),
        "meeting_title": meeting.get("title"),
        "date": meeting.get("scheduled_start", "")[:10] if meeting.get("scheduled_start") else "",
        "time_start": meeting.get("actual_start") or meeting.get("scheduled_start"),
        "time_end": meeting.get("actual_end") or meeting.get("scheduled_end"),
        "sector": meeting.get("sector_name"),
        "sector_id": sector_id,
        "convoked_by": meeting.get("created_by_name") or meeting.get("convoked_by"),
        "participants": meeting.get("participants", []),
        "agenda": meeting.get("agenda_items", []),
        "attachments": meeting.get("attachments", [])
    }
    
    # Adicionar indicadores de risco
    if meeting.get("related_risk_snapshot"):
        prefill["risk_indicators"] = meeting.get("related_risk_snapshot")
    else:
        # Tentar buscar dados atualizados
        if sector_id:
            campaign = await db.nr1_campaigns.find_one(
                {"company_id": company_id, "status": "completed"},
                sort=[("completed_at", -1)]
            )
            if campaign:
                sector_result = await db.nr1_sector_results.find_one({
                    "campaign_id": campaign.get("id"),
                    "sector_id": sector_id
                })
                if sector_result:
                    prefill["risk_indicators"] = {
                        "risk_level": sector_result.get("risk_level"),
                        "score": sector_result.get("average_score"),
                        "responses": sector_result.get("responses_count"),
                        "campaign_name": campaign.get("name")
                    }
    
    # Buscar ações pendentes do setor
    pending_actions = []
    if sector_id:
        actions = await db.action_plans.find({
            "company_id": company_id,
            "sector_id": sector_id,
            "status": {"$in": ["pending", "in_progress"]}
        }, {"_id": 0}).to_list(20)
        pending_actions = actions
    
    prefill["pending_actions"] = pending_actions
    
    # Comparativo com período anterior (se disponível)
    if sector_id:
        previous_campaigns = await db.nr1_campaigns.find(
            {"company_id": company_id, "status": "completed"},
            {"_id": 0}
        ).sort("completed_at", -1).limit(2).to_list(2)
        
        if len(previous_campaigns) >= 2:
            prev_result = await db.nr1_sector_results.find_one({
                "campaign_id": previous_campaigns[1].get("id"),
                "sector_id": sector_id
            })
            if prev_result:
                prefill["previous_period"] = {
                    "risk_level": prev_result.get("risk_level"),
                    "score": prev_result.get("average_score"),
                    "campaign_name": previous_campaigns[1].get("name")
                }
    
    return prefill


def create_minutes_router(db, get_current_user, require_company_access):
    """Factory function para criar router com dependências injetadas"""
    
    @router.post("/meeting/{meeting_id}/generate")
    async def generate_minute(
        meeting_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Gera ata digital a partir de uma reunião"""
        meeting = await db.meetings.find_one({"id": meeting_id}, {"_id": 0})
        if not meeting:
            raise HTTPException(status_code=404, detail="Reunião não encontrada")
        
        company_id = meeting.get("company_id")
        await require_company_access(company_id, current_user)
        
        # Verificar se já existe ata
        existing = await db.digital_minutes.find_one({"meeting_id": meeting_id})
        if existing:
            raise HTTPException(status_code=400, detail="Ata já existe para esta reunião")
        
        # Gerar pré-preenchimento
        prefill = await generate_minute_prefill(db, meeting)
        
        # Criar participantes com status de assinatura
        participants = []
        for p in meeting.get("participants", []):
            participants.append(Participant(
                id=p.get("id", str(uuid.uuid4())),
                name=p.get("name"),
                email=p.get("email"),
                role=p.get("role"),
                attendance_status=p.get("attendance_status", "present"),
                signature_required=p.get("signature_required", False),
                signature_status=SignatureStatus.PENDING
            ).model_dump())
        
        # Criar itens de plano de ação a partir das ações pendentes
        action_items = []
        for action in prefill.get("pending_actions", []):
            action_items.append(ActionPlanItem(
                id=action.get("id", str(uuid.uuid4())),
                action=action.get("action", action.get("title", "")),
                responsible=action.get("responsible", ""),
                deadline=action.get("deadline", ""),
                evidence_required=action.get("evidence"),
                status=action.get("status", "pending")
            ).model_dump())
        
        minute = DigitalMinute(
            meeting_id=meeting_id,
            company_id=company_id,
            sector_id=meeting.get("sector_id"),
            sector_name=meeting.get("sector_name"),
            meeting_type=MeetingType(meeting.get("meeting_type")),
            status=MinuteStatus.DRAFT,
            auto_prefilled=prefill,
            participants=participants,
            action_plan_items=action_items,
            created_by=current_user.get("email")
        )
        
        minute_dict = minute.model_dump()
        await db.digital_minutes.insert_one(minute_dict.copy())
        
        # Atualizar reunião com referência à ata
        await db.meetings.update_one(
            {"id": meeting_id},
            {"$set": {"minute_id": minute.id}}
        )
        
        return {"message": "Ata gerada", "minute": minute_dict}
    
    @router.get("/company/{company_id}")
    async def list_company_minutes(
        company_id: str,
        status: Optional[str] = None,
        sector_id: Optional[str] = None,
        limit: int = 50,
        current_user: dict = Depends(get_current_user)
    ):
        """Lista atas de uma empresa"""
        await require_company_access(company_id, current_user)
        
        query = {"company_id": company_id}
        if status:
            query["status"] = status
        if sector_id:
            query["sector_id"] = sector_id
        
        minutes = await db.digital_minutes.find(
            query,
            {"_id": 0}
        ).sort("created_at", -1).limit(limit).to_list(limit)
        
        return minutes
    
    @router.get("/company/{company_id}/{minute_id}")
    async def get_minute(
        company_id: str,
        minute_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Obtém detalhes de uma ata"""
        await require_company_access(company_id, current_user)
        
        minute = await db.digital_minutes.find_one(
            {"id": minute_id, "company_id": company_id},
            {"_id": 0}
        )
        
        if not minute:
            raise HTTPException(status_code=404, detail="Ata não encontrada")
        
        return minute
    
    @router.put("/company/{company_id}/{minute_id}")
    async def update_minute(
        company_id: str,
        minute_id: str,
        minute_data: MinuteUpdate,
        current_user: dict = Depends(get_current_user)
    ):
        """Atualiza campos editáveis da ata"""
        await require_company_access(company_id, current_user)
        
        # Verificar se ata existe e não está arquivada
        minute = await db.digital_minutes.find_one(
            {"id": minute_id, "company_id": company_id}
        )
        if not minute:
            raise HTTPException(status_code=404, detail="Ata não encontrada")
        
        if minute.get("status") == MinuteStatus.ARCHIVED.value:
            raise HTTPException(status_code=400, detail="Ata arquivada não pode ser editada")
        
        update_data = {k: v for k, v in minute_data.model_dump().items() if v is not None}
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        
        # Processar action_plan_items se fornecidos
        if "action_plan_items" in update_data and update_data["action_plan_items"]:
            processed_items = []
            for item in update_data["action_plan_items"]:
                if isinstance(item, dict):
                    processed_items.append(ActionPlanItem(
                        id=item.get("id", str(uuid.uuid4())),
                        action=item.get("action", ""),
                        responsible=item.get("responsible", ""),
                        deadline=item.get("deadline", ""),
                        evidence_required=item.get("evidence_required"),
                        status=item.get("status", "pending")
                    ).model_dump())
            update_data["action_plan_items"] = processed_items
        
        await db.digital_minutes.update_one(
            {"id": minute_id},
            {"$set": update_data}
        )
        
        return {"message": "Ata atualizada"}
    
    @router.post("/company/{company_id}/{minute_id}/action-items")
    async def add_action_item(
        company_id: str,
        minute_id: str,
        action_data: dict,
        current_user: dict = Depends(get_current_user)
    ):
        """Adiciona item ao plano de ação da ata"""
        await require_company_access(company_id, current_user)
        
        action_item = ActionPlanItem(
            action=action_data.get("action", ""),
            responsible=action_data.get("responsible", ""),
            deadline=action_data.get("deadline", ""),
            evidence_required=action_data.get("evidence_required"),
            status="pending"
        )
        
        result = await db.digital_minutes.update_one(
            {"id": minute_id, "company_id": company_id},
            {
                "$push": {"action_plan_items": action_item.model_dump()},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Ata não encontrada")
        
        return {"message": "Item adicionado", "action_item": action_item.model_dump()}
    
    @router.put("/company/{company_id}/{minute_id}/action-items/{item_id}")
    async def update_action_item(
        company_id: str,
        minute_id: str,
        item_id: str,
        action_data: dict,
        current_user: dict = Depends(get_current_user)
    ):
        """Atualiza item do plano de ação"""
        await require_company_access(company_id, current_user)
        
        result = await db.digital_minutes.update_one(
            {
                "id": minute_id,
                "company_id": company_id,
                "action_plan_items.id": item_id
            },
            {
                "$set": {
                    "action_plan_items.$.action": action_data.get("action"),
                    "action_plan_items.$.responsible": action_data.get("responsible"),
                    "action_plan_items.$.deadline": action_data.get("deadline"),
                    "action_plan_items.$.evidence_required": action_data.get("evidence_required"),
                    "action_plan_items.$.status": action_data.get("status", "pending"),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Ata ou item não encontrado")
        
        return {"message": "Item atualizado"}
    
    @router.post("/company/{company_id}/{minute_id}/ready-for-signature")
    async def set_ready_for_signature(
        company_id: str,
        minute_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Marca ata como pronta para assinatura"""
        await require_company_access(company_id, current_user)
        
        minute = await db.digital_minutes.find_one(
            {"id": minute_id, "company_id": company_id}
        )
        if not minute:
            raise HTTPException(status_code=404, detail="Ata não encontrada")
        
        # Verificar se tem campos obrigatórios preenchidos
        if not minute.get("decisions"):
            raise HTTPException(status_code=400, detail="Preencha o campo 'Decisões' antes de enviar para assinatura")
        
        await db.digital_minutes.update_one(
            {"id": minute_id},
            {
                "$set": {
                    "status": MinuteStatus.READY_FOR_SIGNATURE.value,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        return {"message": "Ata pronta para assinatura"}
    
    @router.post("/company/{company_id}/{minute_id}/send-for-signature")
    async def send_for_signature(
        company_id: str,
        minute_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Envia ata para assinatura dos participantes"""
        await require_company_access(company_id, current_user)
        
        minute = await db.digital_minutes.find_one(
            {"id": minute_id, "company_id": company_id},
            {"_id": 0}
        )
        if not minute:
            raise HTTPException(status_code=404, detail="Ata não encontrada")
        
        if minute.get("status") not in [MinuteStatus.READY_FOR_SIGNATURE.value, MinuteStatus.DRAFT.value]:
            raise HTTPException(status_code=400, detail="Ata não está pronta para envio de assinaturas")
        
        # Filtrar participantes que precisam assinar
        participants_to_sign = [
            p for p in minute.get("participants", [])
            if p.get("signature_required") and p.get("signature_status") == SignatureStatus.PENDING.value
        ]
        
        if not participants_to_sign:
            raise HTTPException(status_code=400, detail="Nenhum participante pendente de assinatura")
        
        # Gerar tokens de assinatura e enviar notificações
        for participant in participants_to_sign:
            signature_token = str(uuid.uuid4())
            
            # Salvar token
            await db.signature_tokens.insert_one({
                "token": signature_token,
                "minute_id": minute_id,
                "participant_id": participant.get("id"),
                "participant_email": participant.get("email"),
                "created_at": datetime.now(timezone.utc).isoformat(),
                "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
                "used": False
            })
            
            # Criar notificação
            notification = {
                "id": str(uuid.uuid4()),
                "user_email": participant.get("email"),
                "type": "signature_request",
                "title": "Solicitação de Assinatura de Ata",
                "message": "Você foi solicitado a assinar a ata da reunião. Clique para revisar e assinar.",
                "data": {
                    "minute_id": minute_id,
                    "signature_token": signature_token
                },
                "read": False,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.notifications.insert_one(notification.copy())
            
            # Log do email mockado
            print(f"[MOCK EMAIL] Solicitação de assinatura enviada para: {participant.get('email')}")
            print(f"  - Ata ID: {minute_id}")
            print(f"  - Token: {signature_token}")
            print(f"  - Link: /assinar-ata/{signature_token}")
        
        # Atualizar status da ata
        await db.digital_minutes.update_one(
            {"id": minute_id},
            {
                "$set": {
                    "status": MinuteStatus.IN_SIGNATURE.value,
                    "signature_request_sent_at": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        return {
            "message": f"Solicitação de assinatura enviada para {len(participants_to_sign)} participante(s)",
            "participants_notified": len(participants_to_sign)
        }
    
    @router.post("/company/{company_id}/{minute_id}/archive")
    async def archive_minute(
        company_id: str,
        minute_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Arquiva a ata (após todas as assinaturas obrigatórias)"""
        await require_company_access(company_id, current_user)
        
        minute = await db.digital_minutes.find_one(
            {"id": minute_id, "company_id": company_id},
            {"_id": 0}
        )
        if not minute:
            raise HTTPException(status_code=404, detail="Ata não encontrada")
        
        # Verificar assinaturas obrigatórias
        required_signatures = [
            p for p in minute.get("participants", [])
            if p.get("signature_required")
        ]
        
        pending_signatures = [
            p for p in required_signatures
            if p.get("signature_status") != SignatureStatus.SIGNED.value
        ]
        
        if pending_signatures:
            names = ", ".join([p.get("name") for p in pending_signatures])
            raise HTTPException(
                status_code=400,
                detail=f"Assinaturas obrigatórias pendentes: {names}"
            )
        
        # Arquivar
        await db.digital_minutes.update_one(
            {"id": minute_id},
            {
                "$set": {
                    "status": MinuteStatus.ARCHIVED.value,
                    "archived_at": datetime.now(timezone.utc).isoformat(),
                    "all_required_signatures_completed": True,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        # Criar entrada no dossiê de evidências
        evidence = {
            "id": str(uuid.uuid4()),
            "company_id": company_id,
            "type": "ata_reuniao",
            "title": f"Ata de Reunião - {minute.get('auto_prefilled', {}).get('meeting_title', '')}",
            "description": f"Ata arquivada da reunião {minute.get('meeting_type')}",
            "source_id": minute_id,
            "source_type": "digital_minute",
            "sector_id": minute.get("sector_id"),
            "sector_name": minute.get("sector_name"),
            "meeting_type": minute.get("meeting_type"),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.evidencias.insert_one(evidence.copy())
        
        return {"message": "Ata arquivada e adicionada ao dossiê de evidências"}
    
    return router


# Importar timedelta para uso no router
from datetime import timedelta


# ============ ENDPOINTS PÚBLICOS PARA ASSINATURA DE ATAS ============

async def get_minute_for_signature(db, token: str):
    """Busca ata pelo token de assinatura"""
    # Buscar token
    token_doc = await db.signature_tokens.find_one({"token": token})
    if not token_doc:
        return None, None, "Token inválido ou expirado"
    
    if token_doc.get("used"):
        return None, token_doc, "Este link de assinatura já foi utilizado"
    
    # Buscar ata
    minute = await db.digital_minutes.find_one(
        {"id": token_doc.get("minute_id")},
        {"_id": 0}
    )
    
    if not minute:
        return None, token_doc, "Ata não encontrada"
    
    return minute, token_doc, None


def create_public_minutes_router(db):
    """Router público para assinaturas de atas (não requer autenticação)"""
    from fastapi import APIRouter, HTTPException, Request
    from pydantic import BaseModel
    import hashlib
    
    public_router = APIRouter(prefix="/minutes/public", tags=["Minutes Public"])
    
    class SignatureSubmit(BaseModel):
        nome_confirmacao: str
        aceite_termos: bool
        assinatura_base64: Optional[str] = None  # Opcional - pode ser assinatura por aceite
    
    @public_router.get("/verify/{token}")
    async def verify_signature_token(token: str):
        """Verifica token de assinatura e retorna dados da ata"""
        minute, token_doc, error = await get_minute_for_signature(db, token)
        
        if error:
            if token_doc and token_doc.get("used"):
                return {
                    "status": "already_signed",
                    "message": "Este link já foi utilizado para assinatura."
                }
            raise HTTPException(status_code=404, detail=error)
        
        # Buscar participante específico
        participant_id = token_doc.get("participant_id")
        participant = None
        for p in minute.get("participants", []):
            if p.get("id") == participant_id:
                participant = p
                break
        
        if not participant:
            raise HTTPException(status_code=404, detail="Participante não encontrado")
        
        # Verificar se já assinou
        if participant.get("signature_status") == "signed":
            return {
                "status": "already_signed",
                "message": "Você já assinou esta ata.",
                "signed_at": participant.get("signed_at")
            }
        
        # Buscar empresa
        empresa = await db.empresas.find_one(
            {"$or": [{"id": minute.get("company_id")}, {"tenant_id": minute.get("company_id")}]},
            {"_id": 0, "razao_social": 1, "nome_fantasia": 1}
        )
        empresa_nome = empresa.get("razao_social") or empresa.get("nome_fantasia") if empresa else "Empresa"
        
        return {
            "status": "pending",
            "participant": {
                "name": participant.get("name"),
                "email": participant.get("email"),
                "role": participant.get("role")
            },
            "minute": {
                "id": minute.get("id"),
                "meeting_type": minute.get("meeting_type"),
                "title": minute.get("auto_prefilled", {}).get("meeting_title", "Reunião"),
                "date": minute.get("auto_prefilled", {}).get("date"),
                "sector_name": minute.get("sector_name"),
                "decisions": minute.get("decisions"),
                "action_plan_items": minute.get("action_plan_items", [])
            },
            "empresa_nome": empresa_nome
        }
    
    @public_router.post("/sign/{token}")
    async def submit_signature(token: str, dados: SignatureSubmit, request: Request):
        """Submete assinatura digital de um participante"""
        minute, token_doc, error = await get_minute_for_signature(db, token)
        
        if error:
            raise HTTPException(status_code=400, detail=error)
        
        if not dados.aceite_termos:
            raise HTTPException(status_code=400, detail="Você deve aceitar os termos para assinar")
        
        participant_id = token_doc.get("participant_id")
        now = datetime.now(timezone.utc).isoformat()
        
        # Capturar informações do request
        client_ip = request.client.host if request.client else "unknown"
        user_agent = request.headers.get("user-agent", "unknown")
        
        # Gerar hash de verificação
        signature_data = f"{token}:{participant_id}:{dados.nome_confirmacao}:{now}"
        signature_hash = hashlib.sha256(signature_data.encode()).hexdigest()[:16]
        
        # Salvar assinatura base64 se fornecida
        assinatura_url = None
        if dados.assinatura_base64:
            import base64
            from pathlib import Path
            try:
                SIGNATURES_DIR = Path("/app/backend/static/assinaturas")
                SIGNATURES_DIR.mkdir(parents=True, exist_ok=True)
                
                img_data = dados.assinatura_base64
                if "base64," in img_data:
                    img_data = img_data.split("base64,")[1]
                
                img_bytes = base64.b64decode(img_data)
                filename = f"ata_{minute.get('id')}_{participant_id}.png"
                filepath = SIGNATURES_DIR / filename
                
                with open(filepath, "wb") as f:
                    f.write(img_bytes)
                
                assinatura_url = f"/static/assinaturas/{filename}"
            except Exception as e:
                print(f"Erro ao salvar assinatura: {e}")
        
        # Atualizar participante na ata
        await db.digital_minutes.update_one(
            {"id": minute.get("id"), "participants.id": participant_id},
            {
                "$set": {
                    "participants.$.signature_status": "signed",
                    "participants.$.signed_at": now,
                    "participants.$.signature_hash": signature_hash,
                    "participants.$.signature_ip": client_ip,
                    "participants.$.signature_user_agent": user_agent,
                    "participants.$.signature_name": dados.nome_confirmacao,
                    "participants.$.signature_url": assinatura_url,
                    "updated_at": now
                }
            }
        )
        
        # Marcar token como usado
        await db.signature_tokens.update_one(
            {"token": token},
            {"$set": {"used": True, "used_at": now}}
        )
        
        # Registrar no audit log
        audit = {
            "id": str(uuid.uuid4()),
            "type": "signature",
            "minute_id": minute.get("id"),
            "participant_id": participant_id,
            "participant_name": dados.nome_confirmacao,
            "action": "signed",
            "ip_address": client_ip,
            "user_agent": user_agent,
            "signature_hash": signature_hash,
            "timestamp": now
        }
        await db.signature_audit_log.insert_one(audit.copy())
        
        # Verificar se todas as assinaturas obrigatórias foram coletadas
        updated_minute = await db.digital_minutes.find_one(
            {"id": minute.get("id")},
            {"_id": 0}
        )
        
        required_signatures = [
            p for p in updated_minute.get("participants", [])
            if p.get("signature_required")
        ]
        all_signed = all(
            p.get("signature_status") == "signed" 
            for p in required_signatures
        )
        
        if all_signed and required_signatures:
            # Atualizar status da ata para pronta para arquivamento
            await db.digital_minutes.update_one(
                {"id": minute.get("id")},
                {
                    "$set": {
                        "status": "ready_for_archive",
                        "all_required_signatures_completed": True,
                        "signatures_completed_at": now,
                        "updated_at": now
                    }
                }
            )
        
        return {
            "success": True,
            "message": "Assinatura registrada com sucesso!",
            "signed_at": now,
            "signature_hash": signature_hash,
            "all_signatures_completed": all_signed
        }
    
    @public_router.get("/status/{minute_id}")
    async def get_signature_status(minute_id: str):
        """Retorna status das assinaturas de uma ata (público)"""
        minute = await db.digital_minutes.find_one(
            {"id": minute_id},
            {"_id": 0, "participants": 1, "status": 1}
        )
        
        if not minute:
            raise HTTPException(status_code=404, detail="Ata não encontrada")
        
        participants = minute.get("participants", [])
        required = [p for p in participants if p.get("signature_required")]
        signed = [p for p in required if p.get("signature_status") == "signed"]
        
        return {
            "status": minute.get("status"),
            "total_required": len(required),
            "total_signed": len(signed),
            "signatures": [
                {
                    "name": p.get("name"),
                    "role": p.get("role"),
                    "signed": p.get("signature_status") == "signed",
                    "signed_at": p.get("signed_at")
                }
                for p in required
            ]
        }
    
    return public_router

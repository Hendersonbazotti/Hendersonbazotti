"""
Router de Inadimplência - Gestão de vencimentos, cobranças e bloqueios
EPIC 13 do Sprint de Estabilização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, Callable
from datetime import datetime, timezone, timedelta
import uuid

router = APIRouter(prefix="/inadimplencia", tags=["inadimplencia"])

# Dependências
db = None
get_current_user = None
security = HTTPBearer()

def set_dependencies(database, auth_func=None):
    global db, get_current_user
    db = database
    get_current_user = auth_func


def require_admin(current_user: dict):
    """Verifica se o usuário é admin"""
    if current_user.get("role") not in ["admin", "superadmin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Acesso negado: apenas administradores podem acessar esta funcionalidade")


class ReminderRequest(BaseModel):
    type: str  # DUE_D10 ou OVERDUE


class BlockRequest(BaseModel):
    reason: Optional[str] = None


@router.get("/dashboard")
async def get_inadimplencia_dashboard(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    Retorna dados do dashboard de inadimplência:
    - due_soon: Empresas com vencimento nos próximos 10 dias (D-10)
    - overdue: Empresas com pagamento vencido
    - blocked: Empresas bloqueadas
    """
    # Verificar autenticação
    if get_current_user:
        current_user = await get_current_user(credentials)
        require_admin(current_user)
    
    if db is None:
        return {"due_soon": [], "overdue": [], "blocked": []}
    
    today = datetime.now(timezone.utc)
    d10_future = today + timedelta(days=10)
    
    due_soon = []
    overdue = []
    blocked = []
    
    # Buscar todas as empresas com assinatura
    empresas = await db.empresas.find(
        {"status": {"$in": ["active", "trial", "past_due", "blocked"]}},
        {"_id": 0}
    ).to_list(1000)
    
    for empresa in empresas:
        # Pegar dados de pagamento/assinatura
        subscription = await db.subscriptions.find_one(
            {"empresa_id": empresa.get("id")},
            {"_id": 0}
        )
        
        if not subscription:
            continue
            
        due_date_str = subscription.get("next_due_date") or subscription.get("due_date")
        if not due_date_str:
            continue
            
        try:
            if isinstance(due_date_str, str):
                due_date = datetime.fromisoformat(due_date_str.replace('Z', '+00:00'))
            else:
                due_date = due_date_str
        except:
            continue
        
        # Verificar se tem parceiro (para comissão)
        attribution = await db.referral_attributions.find_one(
            {"empresa_id": empresa.get("id"), "source_type": "PARTNER"},
            {"_id": 0}
        )
        partner_name = None
        partner_id = None
        if attribution:
            partner = await db.empresas_parceiras.find_one(
                {"id": attribution.get("source_id")},
                {"_id": 0, "nome_empresa": 1, "id": 1}
            )
            if partner:
                partner_name = partner.get("nome_empresa")
                partner_id = partner.get("id")
        
        company_data = {
            "id": empresa.get("id"),
            "name": empresa.get("name") or empresa.get("nome"),
            "cnpj": empresa.get("cnpj"),
            "city": empresa.get("city") or empresa.get("cidade"),
            "state": empresa.get("state") or empresa.get("estado"),
            "due_date": due_date.isoformat(),
            "amount": subscription.get("amount") or subscription.get("valor") or 0,
            "status": empresa.get("status"),
            "partner_name": partner_name,
            "partner_id": partner_id
        }
        
        # Classificar
        if empresa.get("status") == "blocked":
            company_data["days_overdue"] = (today - due_date).days
            blocked.append(company_data)
        elif due_date < today:
            # Vencida
            company_data["days_overdue"] = (today - due_date).days
            overdue.append(company_data)
        elif due_date <= d10_future:
            # A vencer (próximos 10 dias)
            company_data["days_until_due"] = (due_date - today).days
            due_soon.append(company_data)
    
    # Ordenar
    due_soon.sort(key=lambda x: x.get("days_until_due", 0))
    overdue.sort(key=lambda x: x.get("days_overdue", 0), reverse=True)
    blocked.sort(key=lambda x: x.get("days_overdue", 0), reverse=True)
    
    return {
        "due_soon": due_soon,
        "overdue": overdue,
        "blocked": blocked
    }


@router.post("/send-reminder/{empresa_id}")
async def send_reminder(empresa_id: str, request: ReminderRequest, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    Envia email de lembrete/cobrança para a empresa.
    Types: DUE_D10 (lembrete) ou OVERDUE (cobrança)
    Registra em notification_logs.
    """
    # Verificar autenticação
    if get_current_user:
        current_user = await get_current_user(credentials)
        require_admin(current_user)
    
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    subscription = await db.subscriptions.find_one({"empresa_id": empresa_id}, {"_id": 0})
    
    email = empresa.get("email") or empresa.get("email_admin")
    nome = empresa.get("name") or empresa.get("nome")
    valor = subscription.get("amount", 0) if subscription else 0
    vencimento = subscription.get("next_due_date", "") if subscription else ""
    
    if request.type == "DUE_D10":
        subject = f"Lembrete de Vencimento - NR-1 SOCIAL"
        body = f"""Olá {nome},

Este é um lembrete amigável de que sua fatura da NR-1 SOCIAL vence em breve.

Valor: R$ {valor:.2f}
Vencimento: {vencimento}

Evite interrupções no serviço efetuando o pagamento até a data de vencimento.

Atenciosamente,
NR-1 SOCIAL"""
    else:
        subject = f"Cobrança Vencida - NR-1 SOCIAL"
        body = f"""Olá {nome},

Identificamos que sua fatura da NR-1 SOCIAL está vencida.

Valor: R$ {valor:.2f}
Vencimento: {vencimento}

Por favor, regularize sua situação para evitar a suspensão do serviço.

Atenciosamente,
NR-1 SOCIAL"""
    
    # Registrar no notification_logs
    from routes.notification_logs import create_notification_log
    
    log = await create_notification_log(
        type=request.type,
        channel="EMAIL",
        to_email=email,
        from_email="contato@nr1.social.br",
        subject=subject,
        body_preview=body[:200],
        status="PENDING",
        metadata={"empresa_id": empresa_id, "valor": valor}
    )
    
    # Tentar enviar email
    try:
        from email_module import send_email
        await send_email(
            to_email=email,
            to_name=nome,
            subject=subject,
            text_content=body,
            html_content=f"<div style='font-family: Arial; padding: 20px;'>{body.replace(chr(10), '<br>')}</div>",
            template_type="billing_reminder",
            db=db
        )
        
        # Atualizar log
        from routes.notification_logs import update_notification_status
        if log:
            await update_notification_status(log["id"], "SENT")
            
        return {"success": True, "message": f"Email de {request.type} enviado para {email}"}
        
    except Exception as e:
        # Atualizar log com erro
        from routes.notification_logs import update_notification_status
        if log:
            await update_notification_status(log["id"], "ERROR", str(e))
        raise HTTPException(status_code=500, detail=f"Erro ao enviar email: {str(e)}")


@router.post("/block/{empresa_id}")
async def block_empresa(empresa_id: str, request: BlockRequest, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    Bloqueia uma empresa (MANUAL).
    Registra motivo e envia notificação.
    """
    # Verificar autenticação
    if get_current_user:
        current_user = await get_current_user(credentials)
        require_admin(current_user)
    
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    # Atualizar status
    await db.empresas.update_one(
        {"id": empresa_id},
        {"$set": {
            "status": "blocked",
            "blocked_at": datetime.now(timezone.utc).isoformat(),
            "blocked_reason": request.reason or "Inadimplência",
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Registrar notificação
    from routes.notification_logs import create_notification_log
    await create_notification_log(
        type="COMPANY_BLOCKED",
        channel="SYSTEM",
        to_email=empresa.get("email"),
        subject=f"Empresa bloqueada: {empresa.get('name')}",
        body_preview=f"Motivo: {request.reason or 'Inadimplência'}",
        status="SENT",
        metadata={"empresa_id": empresa_id, "reason": request.reason}
    )
    
    return {"success": True, "message": "Empresa bloqueada com sucesso"}


@router.post("/unblock/{empresa_id}")
async def unblock_empresa(empresa_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    Desbloqueia uma empresa.
    """
    # Verificar autenticação
    if get_current_user:
        current_user = await get_current_user(credentials)
        require_admin(current_user)
    
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    await db.empresas.update_one(
        {"id": empresa_id},
        {"$set": {
            "status": "active",
            "unblocked_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        "$unset": {
            "blocked_at": "",
            "blocked_reason": ""
        }}
    )
    
    # Registrar notificação
    from routes.notification_logs import create_notification_log
    await create_notification_log(
        type="COMPANY_UNBLOCKED",
        channel="SYSTEM",
        to_email=empresa.get("email"),
        subject=f"Empresa desbloqueada: {empresa.get('name')}",
        status="SENT",
        metadata={"empresa_id": empresa_id}
    )
    
    return {"success": True, "message": "Empresa desbloqueada com sucesso"}


@router.post("/mark-paid/{empresa_id}")
async def mark_as_paid(empresa_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    Registra pagamento manualmente.
    Se empresa foi indicada por parceiro, gera comissão automaticamente.
    """
    # Verificar autenticação
    if get_current_user:
        current_user = await get_current_user(credentials)
        require_admin(current_user)
    
    if db is None:
        raise HTTPException(status_code=500, detail="Database não configurado")
    
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="Empresa não encontrada")
    
    subscription = await db.subscriptions.find_one({"empresa_id": empresa_id}, {"_id": 0})
    valor = subscription.get("amount", 0) if subscription else 0
    
    # Criar registro de pagamento
    payment_id = str(uuid.uuid4())
    payment = {
        "id": payment_id,
        "empresa_id": empresa_id,
        "amount": valor,
        "status": "PAID",
        "paid_at": datetime.now(timezone.utc).isoformat(),
        "payment_method": "manual",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payments.insert_one(payment)
    
    # Atualizar status da empresa se bloqueada
    if empresa.get("status") == "blocked":
        await db.empresas.update_one(
            {"id": empresa_id},
            {"$set": {"status": "active", "updated_at": datetime.now(timezone.utc).isoformat()}}
        )
    
    # Atualizar próximo vencimento
    if subscription:
        next_due = datetime.now(timezone.utc) + timedelta(days=30)
        await db.subscriptions.update_one(
            {"empresa_id": empresa_id},
            {"$set": {"next_due_date": next_due.isoformat(), "status": "active"}}
        )
    
    # Verificar se tem parceiro para gerar comissão
    commission_generated = False
    commission_amount = 0
    
    attribution = await db.referral_attributions.find_one(
        {"empresa_id": empresa_id, "source_type": "PARTNER"},
        {"_id": 0}
    )
    
    if attribution:
        partner_id = attribution.get("source_id")
        
        # Calcular comissão (25%)
        commission_rate = 0.25
        commission_amount = valor * commission_rate
        
        # Registrar no ledger de comissões
        competence = datetime.now(timezone.utc).strftime("%Y-%m")
        commission = {
            "id": str(uuid.uuid4()),
            "partner_id": partner_id,
            "empresa_id": empresa_id,
            "payment_id": payment_id,
            "base_amount": valor,
            "commission_rate": commission_rate,
            "commission_amount": commission_amount,
            "competence_month": competence,
            "status": "AVAILABLE",  # Disponível para resgate
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.partner_commissions.insert_one(commission)
        commission_generated = True
        
        # Notificar parceiro
        from routes.notification_logs import create_notification_log
        partner = await db.empresas_parceiras.find_one({"id": partner_id}, {"_id": 0})
        if partner:
            await create_notification_log(
                type="COMMISSION_GENERATED",
                channel="SYSTEM",
                to_email=partner.get("email"),
                subject=f"Nova comissão disponível: R$ {commission_amount:.2f}",
                body_preview=f"Pagamento de {empresa.get('name')} gerou comissão",
                status="SENT",
                metadata={
                    "partner_id": partner_id,
                    "empresa_id": empresa_id,
                    "amount": commission_amount
                }
            )
    
    return {
        "success": True,
        "message": "Pagamento registrado com sucesso",
        "payment_id": payment_id,
        "commission_generated": commission_generated,
        "commission_amount": commission_amount if commission_generated else None
    }

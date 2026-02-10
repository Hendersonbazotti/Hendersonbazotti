"""
Router de Telemedicina - Gerenciamento de Colaboradores na Telemedicina
Migrado do server.py para modularização
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from typing import List
from datetime import datetime, timezone
import uuid
import jwt
import io
import secrets

router = APIRouter(tags=["Telemedicina"])
security = HTTPBearer()

db = None
JWT_SECRET = None
JWT_ALGORITHM = "HS256"

# Functions from server.py
require_company_access = None
create_audit_entry = None
AuditActionType = None


def set_dependencies(database, jwt_secret, company_access_fn=None, audit_entry_fn=None, audit_type=None):
    global db, JWT_SECRET, require_company_access, create_audit_entry, AuditActionType
    db = database
    JWT_SECRET = jwt_secret
    require_company_access = company_access_fn
    create_audit_entry = audit_entry_fn
    AuditActionType = audit_type


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")


# ============ ENDPOINTS ============

@router.get("/empresa/{empresa_id}/colaboradores/export-telemedicina")
async def export_colaboradores_telemedicina(empresa_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Exportar colaboradores COM telemedicina para CSV (plataforma médica)"""
    current_user = await get_current_user(credentials)
    
    if require_company_access:
        await require_company_access(empresa_id, current_user)
    
    # Buscar colaboradores com telemedicina
    colaboradores = await db.colaboradores.find({
        "company_id": empresa_id,
        "is_active": True,
        "com_telemedicina": True
    }, {"_id": 0}).sort("nome_completo", 1).to_list(10000)
    
    # Gerar CSV
    csv_lines = ["nome_completo;cpf;telefone;cidade;cep;endereco;email;sexo;setor;turno"]
    
    for c in colaboradores:
        line = ";".join([
            c.get("nome_completo", ""),
            c.get("cpf", ""),
            c.get("telefone", ""),
            c.get("cidade", ""),
            c.get("cep", ""),
            c.get("endereco", ""),
            c.get("email", ""),
            c.get("sexo", ""),
            c.get("setor", ""),
            c.get("turno", "")
        ])
        csv_lines.append(line)
    
    csv_content = "\n".join(csv_lines)
    
    # Audit log
    if create_audit_entry and AuditActionType:
        audit_entry = create_audit_entry(
            tenant_id=empresa_id,
            user_id=current_user["id"],
            user_email=current_user.get("email", ""),
            action_type=AuditActionType.REPORT_EXPORTED,
            entity="colaboradores_telemedicina",
            entity_id=empresa_id,
            metadata={"count": len(colaboradores)}
        )
        await db.audit_logs.insert_one(audit_entry)
    
    return StreamingResponse(
        io.BytesIO(csv_content.encode('utf-8-sig')),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=colaboradores_telemedicina_{empresa_id}.csv"}
    )


@router.post("/empresa/{empresa_id}/colaboradores/{colaborador_id}/enviar-telemedicina")
async def enviar_para_telemedicina(empresa_id: str, colaborador_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Enviar colaborador para a telemedicina"""
    current_user = await get_current_user(credentials)
    
    if require_company_access:
        await require_company_access(empresa_id, current_user)
    
    colaborador = await db.colaboradores.find_one({"id": colaborador_id, "company_id": empresa_id}, {"_id": 0})
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    if colaborador.get("telemedicina_status") == "ativo":
        raise HTTPException(status_code=400, detail="Colaborador já está ativo na telemedicina")
    
    # Atualizar status para pendente
    await db.colaboradores.update_one(
        {"id": colaborador_id},
        {"$set": {
            "telemedicina_status": "pendente",
            "telemedicina_enviado_em": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    # Gerar senha temporária
    senha_temp = secrets.token_urlsafe(8)
    
    # Atualizar para enviado
    await db.colaboradores.update_one(
        {"id": colaborador_id},
        {"$set": {
            "telemedicina_status": "enviado",
            "telemedicina_senha_temp": senha_temp
        }}
    )
    
    # Preparar email (MOCKADO)
    empresa = await db.empresas.find_one({"id": empresa_id}, {"_id": 0, "name": 1})
    empresa_nome = empresa.get("name", "Sua Empresa") if empresa else "Sua Empresa"
    
    email_html = f"""
    <h2>Bem-vindo à NR-1 SOCIAL!</h2>
    <p>Olá {colaborador['nome_completo']},</p>
    <p>A empresa <strong>{empresa_nome}</strong> ativou seu acesso à telemedicina 24h.</p>
    <p><strong>Seus dados de acesso:</strong></p>
    <ul>
        <li>Login: {colaborador['email']}</li>
        <li>Senha temporária: {senha_temp}</li>
    </ul>
    <p>Acesse em: <a href="https://telemedicina.drline.com.br">telemedicina.drline.com.br</a></p>
    <p>Você poderá alterar sua senha no primeiro acesso.</p>
    """
    
    # Registrar email enviado (MOCKADO)
    email_log = {
        "id": str(uuid.uuid4()),
        "to_email": colaborador["email"],
        "to_name": colaborador["nome_completo"],
        "subject": "Acesso à NR-1 SOCIAL ativado!",
        "template_type": "telemedicina_acesso",
        "status": "mocked",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "metadata": {"colaborador_id": colaborador_id, "empresa_id": empresa_id}
    }
    await db.email_logs.insert_one(email_log)
    
    # Audit log
    if create_audit_entry and AuditActionType:
        audit_entry = create_audit_entry(
            tenant_id=empresa_id,
            user_id=current_user["id"],
            user_email=current_user.get("email", ""),
            action_type=AuditActionType.USER_UPDATED,
            entity="colaborador_telemedicina",
            entity_id=colaborador_id,
            metadata={"action": "enviar_telemedicina", "status": "enviado"}
        )
        await db.audit_logs.insert_one(audit_entry)
    
    return {
        "message": "Colaborador enviado para telemedicina (MOCKADO)",
        "email_enviado": True,
        "status": "enviado",
        "aviso": "Em produção, o colaborador receberá email real com instruções de acesso"
    }


@router.post("/empresa/{empresa_id}/colaboradores/enviar-lote")
async def enviar_lote_telemedicina(empresa_id: str, colaborador_ids: List[str], credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Enviar múltiplos colaboradores para telemedicina"""
    current_user = await get_current_user(credentials)
    
    if require_company_access:
        await require_company_access(empresa_id, current_user)
    
    enviados = 0
    erros = []
    
    for cid in colaborador_ids:
        try:
            colaborador = await db.colaboradores.find_one({"id": cid, "company_id": empresa_id}, {"_id": 0})
            if not colaborador:
                erros.append(f"ID {cid}: não encontrado")
                continue
            
            if colaborador.get("telemedicina_status") == "ativo":
                erros.append(f"{colaborador['nome_completo']}: já ativo")
                continue
            
            # Atualizar status
            senha_temp = secrets.token_urlsafe(8)
            
            await db.colaboradores.update_one(
                {"id": cid},
                {"$set": {
                    "telemedicina_status": "enviado",
                    "telemedicina_enviado_em": datetime.now(timezone.utc).isoformat(),
                    "telemedicina_senha_temp": senha_temp,
                    "updated_at": datetime.now(timezone.utc)
                }}
            )
            enviados += 1
            
        except Exception as e:
            erros.append(f"ID {cid}: {str(e)}")
    
    return {
        "enviados": enviados,
        "total_solicitado": len(colaborador_ids),
        "erros": erros,
        "message": f"{enviados} colaboradores enviados para telemedicina (MOCKADO)"
    }

"""
Checkout router for NR-1 Platform
/checkout/* endpoints - Self-service hiring flow (TAREFA 8)
"""
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import bcrypt
import os

from config import db
from email_module import send_email, generate_temp_password

router = APIRouter(prefix="/checkout", tags=["Checkout"])

# Pricing plans
PLANOS_NR1 = [
    {"faixa": "1-50", "nome": "Starter", "preco_por_colaborador": 4.90, "minimo": 149, "recursos": ["Avaliações ilimitadas", "Dashboard em tempo real", "Relatórios PDF", "1 campanha por mês", "Suporte por email"]},
    {"faixa": "51-100", "nome": "Professional", "preco_por_colaborador": 3.90, "minimo": 199, "recursos": ["Campanhas ilimitadas", "Segmentação por setor/turno", "Planos de ação automáticos", "Treinamentos inclusos", "Suporte prioritário"]},
    {"faixa": "101-300", "nome": "Business", "preco_por_colaborador": 2.90, "minimo": 349, "recursos": ["Multi-unidades/filiais", "Exportação de dados", "API de integração", "Gerente de conta dedicado"]},
    {"faixa": "301-1000", "nome": "Enterprise", "preco_por_colaborador": 1.90, "minimo": 599, "recursos": ["SSO/SAML", "Customização de relatórios", "Consultoria trimestral", "SLA garantido"]},
    {"faixa": "1000+", "nome": "Corporate", "preco_por_colaborador": None, "minimo": None, "recursos": ["Ambiente dedicado", "Integração ERP/RH", "Treinamento in-company", "Equipe exclusiva"]}
]


class CheckoutRequest(BaseModel):
    """Data for immediate hiring"""
    empresa_nome: str
    cnpj: str
    cidade: str
    estado: str
    num_colaboradores: int
    email_rh: EmailStr
    nome_rh: str
    telefone: Optional[str] = None
    cont_id: Optional[str] = None
    rep_id: Optional[str] = None


def calcular_plano(num_colaboradores: int) -> dict:
    """Calculate plan based on employee count"""
    if num_colaboradores <= 50:
        plano = PLANOS_NR1[0]
    elif num_colaboradores <= 100:
        plano = PLANOS_NR1[1]
    elif num_colaboradores <= 300:
        plano = PLANOS_NR1[2]
    elif num_colaboradores <= 1000:
        plano = PLANOS_NR1[3]
    else:
        plano = PLANOS_NR1[4]
    
    if plano["preco_por_colaborador"]:
        valor_calculado = num_colaboradores * plano["preco_por_colaborador"]
        valor_final = max(valor_calculado, plano["minimo"])
    else:
        valor_final = None
    
    return {
        "nome": plano["nome"],
        "faixa": plano["faixa"],
        "preco_por_colaborador": plano["preco_por_colaborador"],
        "minimo": plano["minimo"],
        "valor_mensal": round(valor_final, 2) if valor_final else None,
        "recursos": plano["recursos"]
    }


@router.get("/planos")
async def get_planos():
    """Returns all available plans"""
    return {"planos": PLANOS_NR1}


@router.post("/calcular")
async def calcular_preco(num_colaboradores: int):
    """Calculate price based on employee count"""
    if num_colaboradores < 1:
        raise HTTPException(status_code=400, detail="Número de colaboradores deve ser maior que 0")
    
    plano = calcular_plano(num_colaboradores)
    return {
        "num_colaboradores": num_colaboradores,
        "plano": plano
    }


@router.post("/contratar")
async def contratar_imediato(data: CheckoutRequest, background_tasks: BackgroundTasks):
    """
    Immediate hiring - Creates ACTIVE company and HR user
    MVP: No payment gateway (billing later)
    """
    # Check if email exists
    existing_user = await db.users.find_one({"email": data.email_rh}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Este email já está cadastrado. Faça login.")
    
    # Check CNPJ
    existing_empresa = await db.empresas.find_one({"cnpj": data.cnpj}, {"_id": 0})
    if existing_empresa:
        raise HTTPException(status_code=400, detail="Esta empresa já está cadastrada. Entre em contato com o suporte.")
    
    # Calculate plan
    plano = calcular_plano(data.num_colaboradores)
    
    # Generate temporary password
    senha_temp = generate_temp_password()
    hashed_password = bcrypt.hashpw(senha_temp.encode(), bcrypt.gensalt()).decode()
    
    # Create ACTIVE company
    empresa_id = str(uuid.uuid4())
    empresa = {
        "id": empresa_id,
        "name": data.empresa_nome,
        "cnpj": data.cnpj,
        "city": data.cidade,
        "state": data.estado,
        "employees_count": str(data.num_colaboradores),
        "sectors": [],
        "shifts": [],
        "cont_id": data.cont_id,
        "rep_id": data.rep_id,
        "is_active": True,
        "has_portal": True,
        "has_telemedicina": False,
        "finance_email": data.email_rh,
        "asaas_customer_id": None,
        "created_at": datetime.now(timezone.utc),
        "rep_owner_id": data.rep_id,
        "accounting_owner_id": data.cont_id,
        "ownership_expires_at": None,
        "ownership_status": "converted"
    }
    await db.empresas.insert_one(empresa)
    
    # Create HR user
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": data.email_rh,
        "password_hash": hashed_password,
        "name": data.nome_rh,
        "role": "empresa",
        "empresa_id": empresa_id,
        "phone": data.telefone,
        "status": "active",
        "must_change_password": True,
        "created_at": datetime.now(timezone.utc)
    }
    await db.users.insert_one(user)
    
    # Create active subscription
    subscription = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "plano": plano["nome"],
        "valor_mensal": plano["valor_mensal"],
        "num_colaboradores": data.num_colaboradores,
        "status": "active",
        "data_inicio": datetime.now(timezone.utc).isoformat(),
        "proximo_vencimento": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.subscriptions.insert_one(subscription)
    
    # Register hiring
    contratacao = {
        "id": str(uuid.uuid4()),
        "empresa_id": empresa_id,
        "user_id": user_id,
        "plano": plano,
        "origem": {
            "cont_id": data.cont_id,
            "rep_id": data.rep_id
        },
        "status": "pendente_pagamento",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.contratacoes.insert_one(contratacao)
    
    # Send welcome email with credentials
    app_url = os.environ.get('APP_URL', 'https://account-platform.preview.emergentagent.com')
    email_subject = f"🎉 Bem-vindo à Contabilidade Oficial NR-1!"
    email_html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0d9488 0%, #0891b2 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0;">Bem-vindo(a), {data.nome_rh}!</h1>
        </div>
        
        <div style="padding: 30px; background: #f8fafc;">
            <p style="font-size: 16px; color: #334155;">
                Sua empresa <strong>{data.empresa_nome}</strong> foi cadastrada com sucesso no plano <strong>{plano['nome']}</strong>.
            </p>
            
            <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0; border: 1px solid #e2e8f0;">
                <h3 style="color: #0d9488; margin-top: 0;">📧 Seus dados de acesso:</h3>
                <p><strong>Email:</strong> {data.email_rh}</p>
                <p><strong>Senha temporária:</strong> <code style="background: #f1f5f9; padding: 4px 8px; border-radius: 4px;">{senha_temp}</code></p>
                <p style="color: #64748b; font-size: 14px;">⚠️ Você deverá trocar a senha no primeiro acesso.</p>
            </div>
            
            <div style="background: #ecfdf5; border-radius: 8px; padding: 20px; margin: 20px 0; border: 1px solid #6ee7b7;">
                <h3 style="color: #059669; margin-top: 0;">🎓 Próximo passo: Treinamento</h3>
                <p>Preparamos 3 vídeos rápidos para você começar a usar a plataforma imediatamente:</p>
                <ol style="color: #334155;">
                    <li>Como cadastrar setores, cargos e colaboradores</li>
                    <li>Como criar campanha e distribuir via WhatsApp/QR</li>
                    <li>Como ler o dashboard e gerar PDF</li>
                </ol>
                <a href="{app_url}/treinamento-inicio" 
                   style="display: inline-block; background: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
                    Assistir Treinamento
                </a>
            </div>
            
            <div style="text-align: center; margin-top: 30px;">
                <a href="{app_url}/login" 
                   style="display: inline-block; background: #1e293b; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                    Acessar Plataforma
                </a>
            </div>
        </div>
        
        <div style="background: #1e293b; padding: 20px; text-align: center; border-radius: 0 0 8px 8px;">
            <p style="color: #94a3b8; margin: 0; font-size: 14px;">
                CONTABILIDADE OFICIAL NR-1 — Gestão de Riscos Psicossociais
            </p>
        </div>
    </div>
    """
    
    # Send email (background)
    background_tasks.add_task(
        send_email,
        to_email=data.email_rh,
        to_name=data.nome_rh,
        subject=email_subject,
        html_content=email_html,
        text_content=f"Bem-vindo! Login: {data.email_rh} | Senha: {senha_temp} | Acesse: {app_url}/login",
        template_type="checkout_welcome",
        metadata={"empresa_id": empresa_id, "plano": plano["nome"]},
        db=db
    )
    
    # Notify partners (if any)
    if data.cont_id:
        notification = {
            "id": str(uuid.uuid4()),
            "user_id": data.cont_id,
            "type": "nova_empresa_contratou",
            "title": "Nova empresa contratou!",
            "message": f"{data.empresa_nome} acabou de contratar o plano {plano['nome']}",
            "read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notification)
    
    return {
        "success": True,
        "message": "Contratação realizada com sucesso!",
        "empresa_id": empresa_id,
        "email": data.email_rh,
        "senha_temporaria": senha_temp,
        "plano": plano,
        "links": {
            "login": f"{app_url}/login",
            "treinamento": f"{app_url}/treinamento-inicio"
        }
    }


# Onboarding training videos
VIDEOS_TREINAMENTO_ONBOARDING = [
    {
        "id": "1",
        "titulo": "Como cadastrar setores, cargos e colaboradores",
        "descricao": "Aprenda a configurar a estrutura da sua empresa para segmentar as avaliações NR-1.",
        "duracao": "5 min",
        "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ",
        "thumbnail": "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
    },
    {
        "id": "2",
        "titulo": "Como criar campanha e distribuir via WhatsApp/QR",
        "descricao": "Veja como criar uma rodada de avaliação e distribuir para seus colaboradores.",
        "duracao": "7 min",
        "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ",
        "thumbnail": "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
    },
    {
        "id": "3",
        "titulo": "Como ler o dashboard e gerar PDF",
        "descricao": "Entenda os resultados da avaliação e gere relatórios para evidência.",
        "duracao": "6 min",
        "video_url": "https://www.youtube.com/embed/dQw4w9WgXcQ",
        "thumbnail": "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
    }
]

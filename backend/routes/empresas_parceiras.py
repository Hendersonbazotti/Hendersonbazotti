"""
Rotas para gerenciamento de Empresas Parceiras
- Cadastro público de empresas parceiras
- Listagem pública de parceiros aprovados
- Aprovação/Rejeição pelo admin
- Dashboard do Parceiro com CRM de indicações
- Sistema de comissões (25% de R$39,70/funcionário)
"""

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid
import secrets
import os

router = APIRouter(prefix="/api/empresas-parceiras", tags=["empresas-parceiras"])
security = HTTPBearer()

# Dependências injetadas
db = None
_current_user_dep = None

def set_dependencies(database, current_user_dep=None):
    global db, _current_user_dep
    db = database
    _current_user_dep = current_user_dep

# 8 Segmentos de Parceiros Obrigatórios
SEGMENTOS_PARCEIROS = [
    # Consultorias e Serviços Técnicos
    {"id": "consultoria_sst", "nome": "Consultoria de SST"},
    {"id": "empresa_sst", "nome": "Empresa SST"},
    {"id": "consultoria_rh", "nome": "Consultoria de RH"},
    {"id": "consultoria_iso", "nome": "Consultoria ISO"},
    {"id": "sesmt", "nome": "SESMT"},
    
    # Profissionais e Engenharia
    {"id": "engenheiro_seguranca", "nome": "Engenheiros de Segurança do Trabalho"},
    {"id": "medicina_ocupacional", "nome": "Medicina Ocupacional"},
    
    # Jurídico e Seguros
    {"id": "advocacia_trabalhista", "nome": "Advocacia Trabalhista"},
    {"id": "corretora_seguros", "nome": "Corretora de Seguro Empresarial"},
    {"id": "seguros_empresariais", "nome": "Seguros Empresariais"},
    
    # Associações e Sindicatos
    {"id": "associacao_comercial", "nome": "Associação Comercial e Empresarial"},
    {"id": "sindicato_empresarial", "nome": "Sindicato Empresarial"},
    {"id": "sindicato_patronal", "nome": "Sindicato Patronal"},
    
    # Redes e Cooperativas
    {"id": "franqueadora", "nome": "Franqueadora"},
    {"id": "redes", "nome": "Redes"},
    {"id": "cooperativa_pme", "nome": "Cooperativa PME"},
    
    # Comercial e Representantes
    {"id": "consultores_comerciais", "nome": "Consultores Comerciais"},
    {"id": "representantes_b2b", "nome": "Representantes B2B"},
    {"id": "profissional_autonomo", "nome": "Profissionais Autônomos de Consultoria"},
    
    # Outros
    {"id": "contabilidade", "nome": "Contabilidade e Assessoria Contábil"},
    {"id": "treinamento_corporativo", "nome": "Treinamento Corporativo"},
    {"id": "recursos_humanos", "nome": "Recursos Humanos e DP"},
    {"id": "tecnologia_software", "nome": "Tecnologia e Software"},
    {"id": "saude_mental", "nome": "Bem-estar e Saúde Mental"},
]

# Limite de parceiros por cidade/segmento
LIMITE_PARCEIROS_POR_CIDADE_SEGMENTO = 3

# Models
class EmpresaParceiraCreate(BaseModel):
    nome_empresa: str
    cnpj: str
    email: EmailStr
    telefone: str
    site: Optional[str] = None
    cidade: str
    estado: str  # UF de 2 caracteres
    segmento: str  # ID do segmento (obrigatório)
    descricao_servicos: str  # Frase de descrição (ex: "Assessoria para RH")
    responsavel_nome: str
    responsavel_email: EmailStr
    responsavel_telefone: str
    senha: str

class EmpresaParceiraUpdate(BaseModel):
    nome_empresa: Optional[str] = None
    telefone: Optional[str] = None
    site: Optional[str] = None
    cidade: Optional[str] = None
    estado: Optional[str] = None
    descricao_servicos: Optional[str] = None

class EmpresaParceiraApproval(BaseModel):
    status: str  # "aprovado" ou "rejeitado"
    motivo_rejeicao: Optional[str] = None

class IndicacaoCreate(BaseModel):
    empresa_nome: str
    empresa_cnpj: Optional[str] = None
    contato_nome: str
    contato_email: EmailStr
    contato_telefone: Optional[str] = None
    mensagem_personalizada: Optional[str] = None

class DadosBancariosUpdate(BaseModel):
    banco: str
    agencia: str
    conta: str
    tipo_conta: str  # corrente, poupanca
    titular: str
    cpf_cnpj: str
    pix_tipo: Optional[str] = None  # cpf, cnpj, email, telefone, aleatoria
    pix_chave: Optional[str] = None


# ==================== ROTAS PÚBLICAS ====================

@router.get("/segmentos")
async def get_segmentos():
    """Retorna a lista de segmentos de parceiros disponíveis."""
    return {"segmentos": SEGMENTOS_PARCEIROS}


@router.get("/verificar-disponibilidade")
async def verificar_disponibilidade(cidade: str, estado: str, segmento: str):
    """
    Verifica se há vaga disponível para um novo parceiro em uma cidade/segmento.
    Limite: 3 parceiros aprovados por cidade/segmento.
    """
    cidade_normalized = cidade.strip().lower()
    estado_normalized = estado.strip().upper()[:2]
    
    # Contar parceiros aprovados e ativos nesta cidade/segmento
    count = await db.empresas_parceiras.count_documents({
        "cidade": {"$regex": f"^{cidade_normalized}$", "$options": "i"},
        "estado": estado_normalized,
        "segmento": segmento,
        "status": "aprovado",
        "ativo": True
    })
    
    disponivel = count < LIMITE_PARCEIROS_POR_CIDADE_SEGMENTO
    vagas_restantes = max(0, LIMITE_PARCEIROS_POR_CIDADE_SEGMENTO - count)
    
    segmento_nome = next((s["nome"] for s in SEGMENTOS_PARCEIROS if s["id"] == segmento), segmento)
    
    return {
        "disponivel": disponivel,
        "vagas_restantes": vagas_restantes,
        "limite": LIMITE_PARCEIROS_POR_CIDADE_SEGMENTO,
        "cidade": cidade,
        "estado": estado_normalized,
        "segmento": segmento,
        "segmento_nome": segmento_nome,
        "mensagem": f"{'Há' if disponivel else 'Não há'} vaga disponível para {segmento_nome} em {cidade}/{estado_normalized}. {vagas_restantes} vaga(s) restante(s)."
    }


@router.get("/public/list")
async def list_empresas_parceiras_public():
    """
    Lista pública de empresas parceiras aprovadas.
    Organizada por estado (ordem alfabética) e cidade (ordem alfabética).
    """
    # Buscar apenas parceiros aprovados e ativos
    parceiros = await db.empresas_parceiras.find(
        {"status": "aprovado", "ativo": True},
        {
            "_id": 0,
            "id": 1,
            "nome_empresa": 1,
            "email": 1,
            "telefone": 1,
            "site": 1,
            "cidade": 1,
            "estado": 1,
            "segmento": 1,
            "descricao_servicos": 1
        }
    ).sort([("estado", 1), ("cidade", 1), ("nome_empresa", 1)]).to_list(500)
    
    # Adicionar nome do segmento
    segmento_map = {s["id"]: s["nome"] for s in SEGMENTOS_PARCEIROS}
    for p in parceiros:
        p["segmento_nome"] = segmento_map.get(p.get("segmento"), p.get("segmento", ""))
    
    # Organizar por estado
    por_estado = {}
    for p in parceiros:
        estado = p.get("estado", "Outros")
        if estado not in por_estado:
            por_estado[estado] = {
                "estado": estado,
                "nome_estado": get_nome_estado(estado),
                "cidades": {}
            }
        
        cidade = p.get("cidade", "Outras")
        if cidade not in por_estado[estado]["cidades"]:
            por_estado[estado]["cidades"][cidade] = []
        
        por_estado[estado]["cidades"][cidade].append(p)
    
    # Converter para lista ordenada
    resultado = []
    for estado in sorted(por_estado.keys()):
        estado_data = por_estado[estado]
        cidades_list = []
        for cidade in sorted(estado_data["cidades"].keys()):
            cidades_list.append({
                "cidade": cidade,
                "empresas": sorted(estado_data["cidades"][cidade], key=lambda x: x.get("nome_empresa", ""))
            })
        resultado.append({
            "estado": estado,
            "nome_estado": estado_data["nome_estado"],
            "total_empresas": sum(len(c["empresas"]) for c in cidades_list),
            "cidades": cidades_list
        })
    
    return {
        "total": len(parceiros),
        "estados": resultado
    }


@router.post("/public/cadastro")
async def cadastrar_empresa_parceira(
    data: EmpresaParceiraCreate
):
    """
    Cadastro público de nova empresa parceira.
    O cadastro fica pendente até aprovação do admin.
    Validações:
    - Segmento obrigatório (um dos 8 segmentos)
    - Limite de 3 parceiros por cidade/segmento
    - Email e CNPJ únicos em todo o sistema
    """
    from shared.helpers import validate_unique_registration
    
    # Validar segmento
    segmentos_validos = [s["id"] for s in SEGMENTOS_PARCEIROS]
    if data.segmento not in segmentos_validos:
        raise HTTPException(
            status_code=400, 
            detail=f"Segmento inválido. Escolha um dos seguintes: {', '.join(segmentos_validos)}"
        )
    
    # Verificar unicidade de email e CNPJ em todo o sistema
    validation = await validate_unique_registration(
        db,
        email=data.email,
        cnpj=data.cnpj
    )
    
    if not validation["valid"]:
        raise HTTPException(
            status_code=409,
            detail=validation["error_message"]
        )
    
    # Verificar limite de parceiros na cidade/segmento
    cidade_normalized = data.cidade.strip().lower()
    estado_normalized = data.estado.strip().upper()[:2]
    
    count_aprovados = await db.empresas_parceiras.count_documents({
        "cidade": {"$regex": f"^{cidade_normalized}$", "$options": "i"},
        "estado": estado_normalized,
        "segmento": data.segmento,
        "status": "aprovado",
        "ativo": True
    })
    
    segmento_nome = next((s["nome"] for s in SEGMENTOS_PARCEIROS if s["id"] == data.segmento), data.segmento)
    
    if count_aprovados >= LIMITE_PARCEIROS_POR_CIDADE_SEGMENTO:
        raise HTTPException(
            status_code=400, 
            detail=f"Limite de {LIMITE_PARCEIROS_POR_CIDADE_SEGMENTO} parceiros para '{segmento_nome}' em {data.cidade}/{estado_normalized} já foi atingido. Escolha outro segmento ou cidade."
        )
    
    # Hash da senha
    from shared.helpers import hash_password
    hashed_password = hash_password(data.senha)
    
    # Gerar código de referência único
    referral_code = secrets.token_urlsafe(8).upper()[:10]
    
    # Criar novo registro
    novo_parceiro = {
        "id": str(uuid.uuid4()),
        "nome_empresa": data.nome_empresa,
        "cnpj": data.cnpj,
        "email": data.email,
        "telefone": data.telefone,
        "site": data.site,
        "cidade": data.cidade,
        "estado": estado_normalized,
        "segmento": data.segmento,
        "segmento_nome": segmento_nome,
        "descricao_servicos": data.descricao_servicos,
        "responsavel_nome": data.responsavel_nome,
        "responsavel_email": data.responsavel_email,
        "responsavel_telefone": data.responsavel_telefone,
        "senha_hash": hashed_password,
        "referral_code": referral_code,
        "status": "pendente",  # pendente, aprovado, rejeitado
        "ativo": True,
        "dados_bancarios": None,
        "total_indicacoes": 0,
        "total_convertidos": 0,
        "total_comissoes": 0.0,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "approved_at": None,
        "approved_by": None
    }
    
    await db.empresas_parceiras.insert_one(novo_parceiro)
    
    # Criar notificação para admin
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "type": "nova_empresa_parceira",
        "title": "Nova Empresa Parceira",
        "message": f"A empresa {data.nome_empresa} ({segmento_nome} - {data.cidade}/{estado_normalized}) solicitou cadastro como parceira.",
        "data": {"parceiro_id": novo_parceiro["id"]},
        "read": False,
        "for_role": "admin",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "success": True,
        "message": "Cadastro realizado com sucesso! Seu cadastro será analisado em até 48 horas. Você receberá um email quando for aprovado.",
        "parceiro_id": novo_parceiro["id"]
    }


# ==================== ROTAS ADMIN ====================

@router.get("/admin/list")
async def list_empresas_parceiras_admin(
    status: Optional[str] = None
):
    """
    Lista todas as empresas parceiras para o admin.
    Pode filtrar por status: pendente, aprovado, rejeitado.
    """
    query = {}
    if status:
        # Handle status filter - 'aprovado' includes both 'aprovado' and 'ativo'
        if status == 'aprovado':
            query["status"] = {"$in": ["aprovado", "ativo"]}
        elif status == 'rejeitado':
            query["status"] = {"$in": ["rejeitado", "arquivado"]}
        else:
            query["status"] = status
    
    parceiros = await db.empresas_parceiras.find(
        query,
        {"_id": 0, "senha_hash": 0}
    ).sort("created_at", -1).to_list(500)
    
    # Contar por status (incluindo 'ativo' como aprovado)
    total_pendentes = await db.empresas_parceiras.count_documents({"status": "pendente"})
    total_aprovados = await db.empresas_parceiras.count_documents({"status": {"$in": ["aprovado", "ativo"]}})
    total_rejeitados = await db.empresas_parceiras.count_documents({"status": {"$in": ["rejeitado", "arquivado"]}})
    
    return {
        "parceiros": parceiros,
        "stats": {
            "total": total_pendentes + total_aprovados + total_rejeitados,
            "pendentes": total_pendentes,
            "aprovados": total_aprovados,
            "rejeitados": total_rejeitados
        }
    }


@router.get("/admin/pendentes")
async def get_pendentes_count():
    """Retorna o número de parceiros pendentes de aprovação."""
    count = await db.empresas_parceiras.count_documents({"status": "pendente"})
    return {"pendentes": count}


@router.put("/admin/{parceiro_id}/aprovar")
async def aprovar_empresa_parceira(
    parceiro_id: str,
    data: EmpresaParceiraApproval
):
    """
    Aprova, arquiva ou mantém pendente uma empresa parceira.
    
    Status possíveis:
    - "aprovado": Envia email de aprovação
    - "arquivado": Envia email de arquivamento (rejeitada por limite atingido)
    - "pendente": NÃO envia email, apenas atualiza status
    
    Registra em notification_logs para auditoria.
    """
    parceiro = await db.empresas_parceiras.find_one({"id": parceiro_id})
    if not parceiro:
        raise HTTPException(status_code=404, detail="Empresa parceira não encontrada")
    
    # Validar status
    status_validos = ["aprovado", "arquivado", "pendente", "rejeitado"]  # rejeitado = alias para arquivado
    if data.status not in status_validos:
        raise HTTPException(
            status_code=400, 
            detail=f"Status inválido. Use: {', '.join(status_validos)}"
        )
    
    # Normalizar: "rejeitado" -> "arquivado"
    status_final = "arquivado" if data.status == "rejeitado" else data.status
    
    update_data = {
        "status": status_final,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    email_sent = False
    
    if status_final == "aprovado":
        update_data["approved_at"] = datetime.now(timezone.utc).isoformat()
        
        # Criar usuário para acesso ao dashboard
        await create_parceiro_user(db, parceiro)
        
        # Enviar email de aprovação
        try:
            await send_partner_approval_email(parceiro)
            email_sent = True
        except Exception as e:
            print(f"Erro ao enviar email de aprovação: {e}")
            
    elif status_final == "arquivado":
        update_data["motivo_rejeicao"] = data.motivo_rejeicao or "Limite de parceiros atingido para este segmento/cidade"
        update_data["archived_at"] = datetime.now(timezone.utc).isoformat()
        
        # Enviar email de arquivamento
        try:
            await send_partner_archived_email(parceiro)
            email_sent = True
        except Exception as e:
            print(f"Erro ao enviar email de arquivamento: {e}")
            
    elif status_final == "pendente":
        # NÃO enviar email para status pendente
        # Apenas registrar internamente
        pass
    
    await db.empresas_parceiras.update_one(
        {"id": parceiro_id},
        {"$set": update_data}
    )
    
    # Registrar atividade
    await db.activity_logs.insert_one({
        "id": str(uuid.uuid4()),
        "action": "partner_status_changed",
        "entity_type": "empresa_parceira",
        "entity_id": parceiro_id,
        "description": f"Status alterado para '{status_final}' - {parceiro.get('nome_empresa')}",
        "email_sent": email_sent,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "success": True,
        "message": f"Empresa parceira {status_final} com sucesso!",
        "status": status_final,
        "email_enviado": email_sent
    }


@router.put("/admin/{parceiro_id}/toggle-ativo")
async def toggle_ativo_parceiro(
    parceiro_id: str
):
    """Ativa ou desativa um parceiro aprovado."""
    parceiro = await db.empresas_parceiras.find_one({"id": parceiro_id})
    if not parceiro:
        raise HTTPException(status_code=404, detail="Empresa parceira não encontrada")
    
    novo_status = not parceiro.get("ativo", True)
    
    await db.empresas_parceiras.update_one(
        {"id": parceiro_id},
        {"$set": {
            "ativo": novo_status,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {
        "success": True,
        "ativo": novo_status
    }


@router.post("/admin/{parceiro_id}/sync-user")
async def sync_parceiro_user(
    parceiro_id: str
):
    """
    Sincroniza/recria o usuário para um parceiro aprovado.
    Útil para parceiros que foram aprovados mas não tiveram o usuário criado.
    Também corrige o role se o usuário existir com role diferente.
    """
    parceiro = await db.empresas_parceiras.find_one({"id": parceiro_id})
    if not parceiro:
        raise HTTPException(status_code=404, detail="Empresa parceira não encontrada")
    
    if parceiro.get("status") != "aprovado":
        raise HTTPException(
            status_code=400, 
            detail="Apenas parceiros aprovados podem ter usuário sincronizado"
        )
    
    # Normalizar email
    email = parceiro["email"].lower()
    
    # Verificar se já existe usuário
    existing_user = await db.users.find_one({"email": email})
    
    if existing_user:
        # Atualizar empresa_parceira_id e role se necessário
        update_fields = {"empresa_parceira_id": parceiro["id"]}
        changes = []
        
        if existing_user.get("role") != "empresa_parceira":
            update_fields["role"] = "empresa_parceira"
            changes.append(f"role alterado de '{existing_user.get('role')}' para 'empresa_parceira'")
        
        if not existing_user.get("empresa_parceira_id"):
            changes.append("empresa_parceira_id vinculado")
        
        if update_fields:
            await db.users.update_one(
                {"email": email},
                {"$set": update_fields}
            )
        
        return {
            "success": True,
            "message": "Usuário atualizado. " + (", ".join(changes) if changes else "Sem alterações necessárias."),
            "user_exists": True,
            "changes": changes
        }
    
    # Criar usuário
    await create_parceiro_user(db, parceiro)
    
    return {
        "success": True,
        "message": "Usuário criado com sucesso para o parceiro!",
        "user_exists": False
    }


@router.post("/admin/sync-all-users")
async def sync_all_parceiros_users():
    """
    Sincroniza usuários para todos os parceiros aprovados que ainda não têm usuário.
    """
    parceiros_aprovados = await db.empresas_parceiras.find(
        {"status": "aprovado"},
        {"_id": 0}
    ).to_list(500)
    
    created = 0
    skipped = 0
    errors = []
    
    for parceiro in parceiros_aprovados:
        try:
            existing = await db.users.find_one({"email": parceiro["email"]})
            if existing:
                skipped += 1
                continue
            
            await create_parceiro_user(db, parceiro)
            created += 1
        except Exception as e:
            errors.append({
                "parceiro_id": parceiro.get("id"),
                "email": parceiro.get("email"),
                "error": str(e)
            })
    
    return {
        "success": True,
        "created": created,
        "skipped": skipped,
        "errors": errors,
        "total_aprovados": len(parceiros_aprovados)
    }


class PasswordResetRequest(BaseModel):
    force_new: bool = False  # Se True, gera nova senha mesmo que tenha senha_hash


@router.post("/admin/{parceiro_id}/reset-password")
async def reset_parceiro_password(
    parceiro_id: str,
    data: Optional[PasswordResetRequest] = None
):
    """
    Reseta a senha do parceiro, sincronizando a senha do cadastro original ou gerando nova.
    Use force_new=True para gerar uma nova senha temporária.
    """
    from shared.helpers import hash_password
    import secrets
    
    force_new = data.force_new if data else False
    
    parceiro = await db.empresas_parceiras.find_one({"id": parceiro_id})
    if not parceiro:
        raise HTTPException(status_code=404, detail="Empresa parceira não encontrada")
    
    # Normalizar email
    email = parceiro["email"].lower()
    
    # Buscar usuário
    user = await db.users.find_one({"email": email})
    if not user:
        # Criar usuário se não existir
        await create_parceiro_user(db, parceiro)
        return {
            "success": True,
            "message": "Usuário criado com a senha do cadastro original.",
            "user_created": True
        }
    
    # Verificar se parceiro tem senha_hash original e não foi solicitada nova senha
    if parceiro.get("senha_hash") and not force_new:
        # Usar a senha original do cadastro
        # Atualiza AMBOS os campos para garantir compatibilidade
        await db.users.update_one(
            {"email": email},
            {"$set": {
                "password": parceiro["senha_hash"],
                "password_hash": parceiro["senha_hash"]
            }}
        )
        return {
            "success": True,
            "message": "Senha sincronizada com o cadastro original. O parceiro pode usar a mesma senha que definiu no cadastro.",
            "password_synced": True
        }
    else:
        # Gerar nova senha temporária
        temp_password = parceiro.get("responsavel_nome", "Parceiro")[:4].capitalize() + secrets.token_hex(2)
        password_hash = hash_password(temp_password)
        
        # Atualiza AMBOS os campos para garantir compatibilidade
        await db.users.update_one(
            {"email": email},
            {"$set": {
                "password": password_hash,
                "password_hash": password_hash
            }}
        )
        
        # Em produção, enviar por email
        return {
            "success": True,
            "message": f"Nova senha temporária gerada: {temp_password}",
            "temp_password": temp_password,
            "password_generated": True
        }


@router.get("/admin/{parceiro_id}")
async def get_empresa_parceira_detail(
    parceiro_id: str
):
    """Retorna detalhes de uma empresa parceira."""
    parceiro = await db.empresas_parceiras.find_one(
        {"id": parceiro_id},
        {"_id": 0, "senha_hash": 0}
    )
    if not parceiro:
        raise HTTPException(status_code=404, detail="Empresa parceira não encontrada")
    return parceiro


# ==================== HELPERS ====================

async def create_parceiro_user(db, parceiro: dict):
    """Cria um usuário para a empresa parceira acessar o dashboard."""
    from shared.helpers import hash_password
    import secrets
    
    # Normalizar email para lowercase
    email = parceiro["email"].lower()
    
    # Verificar se já existe usuário
    existing = await db.users.find_one({"email": email})
    if existing:
        # Se já existe, atualizar empresa_parceira_id e role
        update_fields = {"empresa_parceira_id": parceiro["id"]}
        
        # Se o usuário não era empresa_parceira, atualizar role
        if existing.get("role") != "empresa_parceira":
            update_fields["role"] = "empresa_parceira"
        
        await db.users.update_one(
            {"email": email},
            {"$set": update_fields}
        )
        return
    
    # Se não tem senha_hash, gerar senha temporária
    if "senha_hash" not in parceiro or not parceiro.get("senha_hash"):
        # Gerar senha temporária: primeiras 4 letras do nome + 4 dígitos
        temp_password = parceiro.get("responsavel_nome", "Parceiro")[:4].capitalize() + secrets.token_hex(2)
        password_hash = hash_password(temp_password)
        # Nota: Em produção, enviar esta senha por email
    else:
        password_hash = parceiro["senha_hash"]
    
    # Nome do responsável (fallback para nome da empresa)
    nome = parceiro.get("responsavel_nome") or parceiro.get("responsavel") or parceiro.get("nome_empresa", "Parceiro")
    
    user = {
        "id": str(uuid.uuid4()),
        "email": email,
        "name": nome,
        "password": password_hash,
        "password_hash": password_hash,  # Salvar em ambos os campos para compatibilidade
        "role": "empresa_parceira",
        "empresa_parceira_id": parceiro["id"],
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user)


def get_nome_estado(uf: str) -> str:
    """Retorna o nome completo do estado a partir da UF."""
    estados = {
        "AC": "Acre", "AL": "Alagoas", "AP": "Amapá", "AM": "Amazonas",
        "BA": "Bahia", "CE": "Ceará", "DF": "Distrito Federal", "ES": "Espírito Santo",
        "GO": "Goiás", "MA": "Maranhão", "MT": "Mato Grosso", "MS": "Mato Grosso do Sul",
        "MG": "Minas Gerais", "PA": "Pará", "PB": "Paraíba", "PR": "Paraná",
        "PE": "Pernambuco", "PI": "Piauí", "RJ": "Rio de Janeiro", "RN": "Rio Grande do Norte",
        "RS": "Rio Grande do Sul", "RO": "Rondônia", "RR": "Roraima", "SC": "Santa Catarina",
        "SP": "São Paulo", "SE": "Sergipe", "TO": "Tocantins"
    }
    return estados.get(uf.upper(), uf)



# ==================== DASHBOARD DO PARCEIRO ====================

async def get_current_parceiro(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Autentica e retorna o parceiro atual."""
    import jwt
    import os
    
    JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
    
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id = payload.get("sub")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user or user.get("role") != "empresa_parceira":
            raise HTTPException(status_code=403, detail="Acesso não autorizado")
        
        parceiro_id = user.get("empresa_parceira_id")
        parceiro = await db.empresas_parceiras.find_one({"id": parceiro_id}, {"_id": 0, "senha_hash": 0})
        
        if not parceiro:
            raise HTTPException(status_code=404, detail="Parceiro não encontrado")
        
        if parceiro.get("status") != "aprovado":
            raise HTTPException(status_code=403, detail="Parceiro não aprovado")
        
        return parceiro
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")


@router.get("/dashboard/me")
async def get_parceiro_dashboard(parceiro: dict = Depends(get_current_parceiro)):
    """Retorna dados do dashboard do parceiro logado."""
    parceiro_id = parceiro["id"]
    parceiro_codigo = parceiro.get("codigo") or parceiro.get("codigo_indicacao")
    
    # Buscar indicações da collection parceiro_indicacoes
    indicacoes = await db.parceiro_indicacoes.find(
        {"parceiro_id": parceiro_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Calcular estatísticas de indicações
    total_indicacoes = len(indicacoes)
    indicacoes_enviadas = len([i for i in indicacoes if i.get("status") == "enviado"])
    indicacoes_cadastradas = len([i for i in indicacoes if i.get("status") == "cadastrado"])
    indicacoes_ativas = len([i for i in indicacoes if i.get("status") == "ativo"])
    indicacoes_expiradas = len([i for i in indicacoes if i.get("status") == "expirado"])
    
    # Buscar empresas indicadas pelo código do parceiro
    query_empresas = {"$or": [
        {"parceiro_indicador_id": parceiro_id},
        {"parceiro_codigo": parceiro_codigo},
        {"indicado_por": parceiro_id}
    ]}
    
    empresas_indicadas = await db.empresas.find(
        query_empresas,
        {"_id": 0, "nome_fantasia": 1, "status": 1, "total_colaboradores": 1, "valor_contrato_mensal": 1}
    ).to_list(100)
    
    # Contar empresas ativas e colaboradores
    empresas_ativas = [e for e in empresas_indicadas if e.get("status") in ["ativo", "ativa"]]
    total_clientes_ativos = len(empresas_ativas)
    total_funcionarios_ativos = sum(e.get("total_colaboradores", 0) for e in empresas_ativas)
    
    # Se não tiver colaboradores, buscar da collection colaboradores
    if total_funcionarios_ativos == 0:
        for emp in empresas_ativas:
            emp_nome = emp.get("nome_fantasia")
            # Buscar empresa pelo nome para pegar o ID
            empresa_doc = await db.empresas.find_one({"nome_fantasia": emp_nome})
            if empresa_doc:
                count = await db.colaboradores.count_documents({"empresa_id": str(empresa_doc["_id"])})
                total_funcionarios_ativos += count
    
    # Buscar comissões
    comissoes = await db.parceiro_comissoes.find(
        {"parceiro_id": parceiro_id},
        {"_id": 0}
    ).sort("mes_referencia", -1).to_list(24)
    
    # Se não tiver comissões na collection, buscar da collection comissoes
    if not comissoes:
        comissoes = await db.comissoes.find(
            {"parceiro_codigo": parceiro_codigo},
            {"_id": 0}
        ).sort("mes_referencia", -1).to_list(24)
    
    total_comissoes_pendentes = sum(c.get("valor", c.get("valor_comissao", 0)) for c in comissoes if c.get("status") == "pendente")
    total_comissoes_pagas = sum(c.get("valor", c.get("valor_comissao", 0)) for c in comissoes if c.get("status") == "pago")
    
    # Calcular valor total gerado pelas indicadas
    valor_total_contratos = sum(e.get("valor_contrato_mensal", 0) for e in empresas_ativas)
    
    # Comissão mensal = 25% do valor dos contratos
    comissao_mensal = valor_total_contratos * 0.25
    
    # Se não tiver indicações formais, usar as empresas indicadas como indicações
    if total_indicacoes == 0 and empresas_indicadas:
        total_indicacoes = len(empresas_indicadas)
        indicacoes_ativas = total_clientes_ativos
    
    return {
        "parceiro": parceiro,
        "stats": {
            "total_indicacoes": total_indicacoes,
            "indicacoes_enviadas": indicacoes_enviadas,
            "indicacoes_cadastradas": indicacoes_cadastradas,
            "indicacoes_ativas": indicacoes_ativas,
            "indicacoes_expiradas": indicacoes_expiradas,
            "total_clientes_ativos": total_clientes_ativos,
            "total_funcionarios_ativos": total_funcionarios_ativos,
            "comissao_mensal": round(comissao_mensal, 2),
            "comissao_mensal_projetada": round(comissao_mensal, 2),
            "total_comissoes_pendentes": round(total_comissoes_pendentes, 2),
            "total_comissoes_pagas": round(total_comissoes_pagas, 2),
            "valor_total_contratos": round(valor_total_contratos, 2)
        },
        "empresas_indicadas": empresas_indicadas,
        "indicacoes_recentes": indicacoes[:10],
        "comissoes_recentes": comissoes[:6]
    }


@router.get("/dashboard/indicacoes")
async def get_indicacoes(parceiro: dict = Depends(get_current_parceiro)):
    """Lista todas as indicações do parceiro."""
    indicacoes = await db.parceiro_indicacoes.find(
        {"parceiro_id": parceiro["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    
    return {"indicacoes": indicacoes}


@router.post("/dashboard/indicacoes")
async def criar_indicacao(
    data: IndicacaoCreate,
    parceiro: dict = Depends(get_current_parceiro)
):
    """
    Cria uma nova indicação de cliente.
    Gera um link de referência único com expiração de 20 dias.
    """
    # Gerar código único para a indicação
    indicacao_code = secrets.token_urlsafe(12)
    expira_em = datetime.now(timezone.utc) + timedelta(days=20)
    
    indicacao = {
        "id": str(uuid.uuid4()),
        "parceiro_id": parceiro["id"],
        "parceiro_nome": parceiro["nome_empresa"],
        "code": indicacao_code,
        "empresa_nome": data.empresa_nome,
        "empresa_cnpj": data.empresa_cnpj,
        "contato_nome": data.contato_nome,
        "contato_email": data.contato_email,
        "contato_telefone": data.contato_telefone or "",
        "mensagem_personalizada": data.mensagem_personalizada,
        "status": "enviado",  # enviado, cadastrado, ativo, expirado
        "link_referencia": f"/cadastro-empresa?ref={indicacao_code}",
        "expira_em": expira_em.isoformat(),
        "empresa_cadastrada_id": None,
        "cadastrado_em": None,
        "ativado_em": None,
        "email_enviado": False,
        "email_enviado_em": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.parceiro_indicacoes.insert_one(indicacao)
    
    # Atualizar contador do parceiro
    await db.empresas_parceiras.update_one(
        {"id": parceiro["id"]},
        {"$inc": {"total_indicacoes": 1}}
    )
    
    # Criar notificação para o parceiro
    await criar_notificacao_parceiro(
        parceiro_id=parceiro["id"],
        tipo="indicacao_enviada",
        titulo="Nova Indicação Criada",
        mensagem=f"Indicação para {data.empresa_nome} criada com sucesso. Link válido até {expira_em.strftime('%d/%m/%Y')}.",
        dados={"indicacao_id": indicacao["id"], "empresa_nome": data.empresa_nome}
    )
    
    return {
        "success": True,
        "indicacao": {k: v for k, v in indicacao.items() if k != "_id"},
        "link_completo": f"https://nr1social.com.br{indicacao['link_referencia']}",
        "expira_em": expira_em.isoformat()
    }


@router.post("/dashboard/indicacoes/{indicacao_id}/enviar-email")
async def enviar_email_indicacao(
    indicacao_id: str,
    parceiro: dict = Depends(get_current_parceiro)
):
    """
    Envia email para o contato da indicação com o PDF de apresentação.
    O email aparece como se fosse enviado pelo parceiro.
    """
    indicacao = await db.parceiro_indicacoes.find_one({
        "id": indicacao_id,
        "parceiro_id": parceiro["id"]
    })
    
    if not indicacao:
        raise HTTPException(status_code=404, detail="Indicação não encontrada")
    
    # Enviar email real com PDF
    try:
        await send_referral_email_with_pdf(
            to_email=indicacao["contato_email"],
            to_name=indicacao["contato_nome"],
            empresa_nome=indicacao["empresa_nome"],
            parceiro_nome=parceiro["nome_empresa"],
            parceiro_email=parceiro["email"],
            link_referencia=indicacao["link_referencia"],
            mensagem_personalizada=indicacao.get("mensagem_personalizada"),
            indicacao_id=indicacao_id
        )
        
        await db.parceiro_indicacoes.update_one(
            {"id": indicacao_id},
            {"$set": {
                "email_enviado": True,
                "email_enviado_em": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        return {
            "success": True,
            "message": f"Email enviado para {indicacao['contato_email']}"
        }
    except Exception as e:
        print(f"Erro ao enviar email de indicação: {e}")
        raise HTTPException(status_code=500, detail=f"Erro ao enviar email: {str(e)}")


@router.get("/dashboard/comissoes")
async def get_comissoes(parceiro: dict = Depends(get_current_parceiro)):
    """Lista todas as comissões do parceiro."""
    comissoes = await db.parceiro_comissoes.find(
        {"parceiro_id": parceiro["id"]},
        {"_id": 0}
    ).sort("mes_referencia", -1).to_list(100)
    
    # Calcular totais
    total_pendente = sum(c.get("valor", 0) for c in comissoes if c.get("status") == "pendente")
    total_pago = sum(c.get("valor", 0) for c in comissoes if c.get("status") == "pago")
    
    return {
        "comissoes": comissoes,
        "totais": {
            "pendente": round(total_pendente, 2),
            "pago": round(total_pago, 2),
            "total": round(total_pendente + total_pago, 2)
        }
    }


@router.get("/dashboard/dados-bancarios")
async def get_dados_bancarios(parceiro: dict = Depends(get_current_parceiro)):
    """Retorna os dados bancários do parceiro."""
    dados = parceiro.get("dados_bancarios")
    return {"dados_bancarios": dados}


@router.put("/dashboard/dados-bancarios")
async def update_dados_bancarios(
    data: DadosBancariosUpdate,
    parceiro: dict = Depends(get_current_parceiro)
):
    """Atualiza os dados bancários do parceiro para recebimento de comissões."""
    dados_bancarios = {
        "banco": data.banco,
        "agencia": data.agencia,
        "conta": data.conta,
        "tipo_conta": data.tipo_conta,
        "titular": data.titular,
        "cpf_cnpj": data.cpf_cnpj,
        "pix_tipo": data.pix_tipo,
        "pix_chave": data.pix_chave,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.empresas_parceiras.update_one(
        {"id": parceiro["id"]},
        {"$set": {"dados_bancarios": dados_bancarios}}
    )
    
    return {
        "success": True,
        "message": "Dados bancários atualizados com sucesso"
    }


@router.get("/dashboard/clientes-ativos")
async def get_clientes_ativos(parceiro: dict = Depends(get_current_parceiro)):
    """
    Lista os clientes ativos (empresas convertidas) indicados pelo parceiro.
    Mostra total de funcionários e valor de comissão gerada.
    """
    empresas = await db.empresas.find(
        {"parceiro_indicador_id": parceiro["id"], "status": "ativo"},
        {"_id": 0, "id": 1, "name": 1, "num_colaboradores": 1, "created_at": 1}
    ).to_list(100)
    
    # Calcular comissão por empresa
    clientes = []
    total_funcionarios = 0
    total_comissao = 0
    
    for emp in empresas:
        num_func = emp.get("num_colaboradores", 0)
        comissao = num_func * 39.70 * 0.25
        
        clientes.append({
            "id": emp["id"],
            "nome": emp["name"],
            "funcionarios": num_func,
            "comissao_mensal": round(comissao, 2),
            "desde": emp.get("created_at")
        })
        
        total_funcionarios += num_func
        total_comissao += comissao
    
    return {
        "clientes": clientes,
        "totais": {
            "total_clientes": len(clientes),
            "total_funcionarios": total_funcionarios,
            "comissao_mensal_total": round(total_comissao, 2)
        }
    }


@router.get("/dashboard/link-referencia")
async def get_link_referencia(parceiro: dict = Depends(get_current_parceiro)):
    """Retorna o link de referência geral do parceiro."""
    referral_code = parceiro.get("referral_code")
    
    if not referral_code:
        # Gerar se não existir
        referral_code = secrets.token_urlsafe(8).upper()[:10]
        await db.empresas_parceiras.update_one(
            {"id": parceiro["id"]},
            {"$set": {"referral_code": referral_code}}
        )
    
    return {
        "referral_code": referral_code,
        "link": f"/cadastro-empresa?parceiro={referral_code}",
        "link_completo": f"https://nr1social.com.br/cadastro-empresa?parceiro={referral_code}"
    }


@router.get("/apresentacao/{codigo}")
async def get_apresentacao_parceiro(codigo: str):
    """
    Endpoint PÚBLICO para exibir a página de apresentação do parceiro.
    Não requer autenticação - usado para compartilhamento via WhatsApp.
    """
    # Buscar parceiro pelo referral_code
    parceiro = await db.empresas_parceiras.find_one(
        {"referral_code": codigo, "status": "aprovado"},
        {"_id": 0, "nome_empresa": 1, "id": 1, "pdf_apresentacao_url": 1, "referral_code": 1}
    )
    
    if not parceiro:
        # Tentar buscar por código de indicação
        indicacao = await db.parceiro_indicacoes.find_one({"code": codigo}, {"_id": 0})
        if indicacao:
            parceiro = await db.empresas_parceiras.find_one(
                {"id": indicacao.get("parceiro_id"), "status": "aprovado"},
                {"_id": 0, "nome_empresa": 1, "id": 1, "pdf_apresentacao_url": 1, "referral_code": 1}
            )
    
    if not parceiro:
        raise HTTPException(status_code=404, detail="Parceiro não encontrado ou não está ativo")
    
    # Determinar URL do PDF
    pdf_url = parceiro.get("pdf_apresentacao_url") or "/api/pdfs/nr1_social_apresentacao.pdf"
    
    return {
        "parceiro": {
            "nome_empresa": parceiro.get("nome_empresa"),
            "referral_code": parceiro.get("referral_code")
        },
        "pdf_url": pdf_url
    }


@router.get("/dashboard/pdf-apresentacao")
async def get_pdf_apresentacao(parceiro: dict = Depends(get_current_parceiro)):
    """Retorna o link para o PDF de apresentação do parceiro (personalizado ou padrão)."""
    # Verificar se o parceiro tem PDF personalizado
    pdf_personalizado = parceiro.get("pdf_apresentacao_url")
    
    if pdf_personalizado:
        return {
            "pdf_url": pdf_personalizado,
            "nome": parceiro.get("pdf_apresentacao_nome", "PDF Personalizado"),
            "personalizado": True,
            "uploaded_at": parceiro.get("pdf_uploaded_at")
        }
    
    # Retornar PDF padrão
    return {
        "pdf_url": "/api/pdfs/nr1_social_apresentacao.pdf",
        "nome": "NR-1 SOCIAL - Apresentação para Empresas",
        "personalizado": False
    }


@router.post("/dashboard/pdf-apresentacao/upload")
async def upload_pdf_apresentacao(
    file: UploadFile = File(...),
    parceiro: dict = Depends(get_current_parceiro)
):
    """
    Faz upload de um PDF de apresentação personalizado para o parceiro.
    O PDF será usado nos emails de indicação e link de compartilhamento.
    """
    # Validar tipo de arquivo
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Apenas arquivos PDF são permitidos")
    
    # Validar tamanho (max 20MB)
    content = await file.read()
    if len(content) > 20 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Arquivo muito grande. Máximo 20MB")
    
    # Criar diretório se não existir
    upload_dir = "/app/backend/static/pdfs/parceiros"
    os.makedirs(upload_dir, exist_ok=True)
    
    # Gerar nome único para o arquivo
    parceiro_id = parceiro["id"]
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    safe_filename = f"parceiro_{parceiro_id}_{timestamp}.pdf"
    file_path = os.path.join(upload_dir, safe_filename)
    
    # Salvar arquivo
    with open(file_path, "wb") as f:
        f.write(content)
    
    # URL pública do PDF
    pdf_url = f"/api/pdfs/parceiros/{safe_filename}"
    
    # Atualizar parceiro no banco de dados
    await db.empresas_parceiras.update_one(
        {"id": parceiro_id},
        {"$set": {
            "pdf_apresentacao_url": pdf_url,
            "pdf_apresentacao_nome": file.filename,
            "pdf_uploaded_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {
        "success": True,
        "message": "PDF enviado com sucesso",
        "pdf_url": pdf_url,
        "nome": file.filename
    }


@router.delete("/dashboard/pdf-apresentacao")
async def delete_pdf_apresentacao(parceiro: dict = Depends(get_current_parceiro)):
    """Remove o PDF personalizado e volta a usar o padrão."""
    parceiro_id = parceiro["id"]
    
    # Remover arquivo se existir
    pdf_url = parceiro.get("pdf_apresentacao_url")
    if pdf_url and "parceiros" in pdf_url:
        filename = pdf_url.split("/")[-1]
        file_path = f"/app/backend/static/pdfs/parceiros/{filename}"
        if os.path.exists(file_path):
            os.remove(file_path)
    
    # Atualizar parceiro
    await db.empresas_parceiras.update_one(
        {"id": parceiro_id},
        {"$unset": {
            "pdf_apresentacao_url": "",
            "pdf_apresentacao_nome": "",
            "pdf_uploaded_at": ""
        }}
    )
    
    return {
        "success": True,
        "message": "PDF removido. Usando apresentação padrão."
    }


# ==================== NOTIFICAÇÕES DO PARCEIRO ====================

@router.get("/dashboard/notificacoes")
async def get_notificacoes(
    parceiro: dict = Depends(get_current_parceiro),
    apenas_nao_lidas: bool = False
):
    """
    Retorna as notificações do parceiro.
    Inclui mudanças de status de indicações, comissões, etc.
    """
    query = {"parceiro_id": parceiro["id"]}
    if apenas_nao_lidas:
        query["lida"] = False
    
    notificacoes = await db.parceiro_notificacoes.find(
        query,
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    # Contar não lidas
    nao_lidas = await db.parceiro_notificacoes.count_documents({
        "parceiro_id": parceiro["id"],
        "lida": False
    })
    
    return {
        "notificacoes": notificacoes,
        "nao_lidas": nao_lidas
    }


@router.put("/dashboard/notificacoes/{notificacao_id}/marcar-lida")
async def marcar_notificacao_lida(
    notificacao_id: str,
    parceiro: dict = Depends(get_current_parceiro)
):
    """Marca uma notificação como lida."""
    result = await db.parceiro_notificacoes.update_one(
        {"id": notificacao_id, "parceiro_id": parceiro["id"]},
        {"$set": {"lida": True, "lida_em": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notificação não encontrada")
    
    return {"success": True}


@router.put("/dashboard/notificacoes/marcar-todas-lidas")
async def marcar_todas_notificacoes_lidas(
    parceiro: dict = Depends(get_current_parceiro)
):
    """Marca todas as notificações como lidas."""
    result = await db.parceiro_notificacoes.update_many(
        {"parceiro_id": parceiro["id"], "lida": False},
        {"$set": {"lida": True, "lida_em": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"success": True, "marcadas": result.modified_count}


async def criar_notificacao_parceiro(
    parceiro_id: str,
    tipo: str,
    titulo: str,
    mensagem: str,
    dados: dict = None,
    icone: str = None
):
    """
    Cria uma notificação para o parceiro.
    Tipos: indicacao_cadastrada, indicacao_ativa, indicacao_expirada, comissao_gerada, comissao_paga
    """
    notificacao = {
        "id": str(uuid.uuid4()),
        "parceiro_id": parceiro_id,
        "tipo": tipo,
        "titulo": titulo,
        "mensagem": mensagem,
        "dados": dados or {},
        "icone": icone or get_icone_notificacao(tipo),
        "lida": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.parceiro_notificacoes.insert_one(notificacao)
    return notificacao


def get_icone_notificacao(tipo: str) -> str:
    """Retorna o ícone apropriado para o tipo de notificação."""
    icones = {
        "indicacao_enviada": "send",
        "indicacao_cadastrada": "user-plus",
        "indicacao_ativa": "check-circle",
        "indicacao_expirada": "clock",
        "comissao_gerada": "dollar-sign",
        "comissao_paga": "wallet",
        "aprovacao": "badge-check",
        "sistema": "bell"
    }
    return icones.get(tipo, "bell")


# ==================== FUNÇÕES PARA ATUALIZAÇÃO DE STATUS ====================

async def atualizar_status_indicacao(
    indicacao_code: str,
    novo_status: str,
    empresa_id: str = None
):
    """
    Atualiza o status de uma indicação e notifica o parceiro.
    Chamado quando uma empresa indicada se cadastra ou ativa.
    
    Status possíveis: enviado -> cadastrado -> ativo | expirado
    """
    indicacao = await db.parceiro_indicacoes.find_one({"code": indicacao_code})
    if not indicacao:
        return None
    
    status_atual = indicacao.get("status")
    parceiro_id = indicacao.get("parceiro_id")
    empresa_nome = indicacao.get("empresa_nome")
    
    # Validar transição de status
    transicoes_validas = {
        "enviado": ["cadastrado", "expirado"],
        "cadastrado": ["ativo", "expirado"],
        "ativo": [],
        "expirado": []
    }
    
    if novo_status not in transicoes_validas.get(status_atual, []):
        return None
    
    # Atualizar indicação
    update_data = {
        "status": novo_status,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if novo_status == "cadastrado":
        update_data["cadastrado_em"] = datetime.now(timezone.utc).isoformat()
        update_data["empresa_cadastrada_id"] = empresa_id
    elif novo_status == "ativo":
        update_data["ativado_em"] = datetime.now(timezone.utc).isoformat()
    
    await db.parceiro_indicacoes.update_one(
        {"code": indicacao_code},
        {"$set": update_data}
    )
    
    # Criar notificação para o parceiro
    notificacoes_config = {
        "cadastrado": {
            "tipo": "indicacao_cadastrada",
            "titulo": "Cliente Cadastrado!",
            "mensagem": f"A empresa {empresa_nome} se cadastrou através do seu link! Acompanhe o progresso no seu CRM."
        },
        "ativo": {
            "tipo": "indicacao_ativa",
            "titulo": "Cliente Ativado! 💰",
            "mensagem": f"A empresa {empresa_nome} ativou a assinatura! Você começará a receber comissões."
        },
        "expirado": {
            "tipo": "indicacao_expirada",
            "titulo": "Link Expirado",
            "mensagem": f"O link de indicação para {empresa_nome} expirou. Crie uma nova indicação se necessário."
        }
    }
    
    if novo_status in notificacoes_config:
        config = notificacoes_config[novo_status]
        await criar_notificacao_parceiro(
            parceiro_id=parceiro_id,
            tipo=config["tipo"],
            titulo=config["titulo"],
            mensagem=config["mensagem"],
            dados={"indicacao_id": indicacao["id"], "empresa_nome": empresa_nome, "empresa_id": empresa_id}
        )
    
    # Se ativou, atualizar contador de convertidos
    if novo_status == "ativo":
        await db.empresas_parceiras.update_one(
            {"id": parceiro_id},
            {"$inc": {"total_convertidos": 1}}
        )
    
    return indicacao


@router.post("/webhook/indicacao-status")
async def webhook_atualizar_status_indicacao(
    code: str,
    status: str,
    empresa_id: str = None
):
    """
    Webhook interno para atualizar status de indicação.
    Chamado pelo sistema quando uma empresa indicada realiza uma ação.
    """
    resultado = await atualizar_status_indicacao(code, status, empresa_id)
    
    if not resultado:
        raise HTTPException(status_code=404, detail="Indicação não encontrada ou transição inválida")
    
    return {"success": True, "status": status}


# ==================== SISTEMA DE COMISSÕES ====================

VALOR_POR_FUNCIONARIO = 39.70
PORCENTAGEM_COMISSAO = 0.25  # 25%

async def calcular_comissao_parceiro(parceiro_id: str, mes: str = None) -> dict:
    """
    Calcula a comissão do parceiro para um mês específico.
    Se não informado, calcula para o mês atual.
    
    Comissão: 25% de R$39,70 por funcionário ativo de empresas indicadas
    """
    from calendar import monthrange
    
    if not mes:
        now = datetime.now(timezone.utc)
        mes = now.strftime("%Y-%m")
    
    ano, mes_num = mes.split("-")
    _, ultimo_dia = monthrange(int(ano), int(mes_num))
    
    # Buscar indicações ativas do parceiro
    indicacoes_ativas = await db.parceiro_indicacoes.find({
        "parceiro_id": parceiro_id,
        "status": "ativo"
    }).to_list(1000)
    
    total_funcionarios = 0
    total_comissao = 0.0
    detalhes_empresas = []
    
    for indicacao in indicacoes_ativas:
        empresa_id = indicacao.get("empresa_cadastrada_id")
        if not empresa_id:
            continue
        
        # Buscar dados da empresa
        empresa = await db.empresas.find_one(
            {"id": empresa_id, "status": "ativo"},
            {"_id": 0, "id": 1, "name": 1, "num_colaboradores": 1}
        )
        
        if empresa:
            num_func = empresa.get("num_colaboradores", 0)
            comissao_empresa = num_func * VALOR_POR_FUNCIONARIO * PORCENTAGEM_COMISSAO
            
            total_funcionarios += num_func
            total_comissao += comissao_empresa
            
            detalhes_empresas.append({
                "empresa_id": empresa["id"],
                "empresa_nome": empresa["name"],
                "funcionarios": num_func,
                "valor_base": num_func * VALOR_POR_FUNCIONARIO,
                "comissao": comissao_empresa
            })
    
    return {
        "mes": mes,
        "total_funcionarios": total_funcionarios,
        "total_comissao": round(total_comissao, 2),
        "porcentagem": f"{PORCENTAGEM_COMISSAO * 100}%",
        "valor_por_funcionario": VALOR_POR_FUNCIONARIO,
        "detalhes_empresas": detalhes_empresas
    }


async def registrar_comissao_mensal(parceiro_id: str, mes: str = None):
    """
    Registra a comissão do mês na collection de comissões.
    Usado para histórico e pagamento.
    """
    if not mes:
        now = datetime.now(timezone.utc)
        mes = now.strftime("%Y-%m")
    
    # Verificar se já existe registro para este mês
    existente = await db.parceiro_comissoes.find_one({
        "parceiro_id": parceiro_id,
        "mes": mes
    })
    
    if existente:
        return existente
    
    # Calcular comissão
    calculo = await calcular_comissao_parceiro(parceiro_id, mes)
    
    # Buscar parceiro
    parceiro = await db.empresas_parceiras.find_one({"id": parceiro_id}, {"_id": 0})
    
    comissao = {
        "id": str(uuid.uuid4()),
        "parceiro_id": parceiro_id,
        "parceiro_nome": parceiro.get("nome_empresa", ""),
        "mes": mes,
        "total_funcionarios": calculo["total_funcionarios"],
        "valor_comissao": calculo["total_comissao"],
        "detalhes": calculo["detalhes_empresas"],
        "status": "pendente",  # pendente, aprovado, pago
        "aprovado_em": None,
        "pago_em": None,
        "comprovante_url": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.parceiro_comissoes.insert_one(comissao)
    
    # Notificar parceiro
    if calculo["total_comissao"] > 0:
        await criar_notificacao_parceiro(
            parceiro_id=parceiro_id,
            tipo="comissao_gerada",
            titulo=f"Comissão de {mes} Calculada",
            mensagem=f"Sua comissão do mês de {mes} foi calculada: R$ {calculo['total_comissao']:.2f} ({calculo['total_funcionarios']} funcionários ativos)",
            dados={"comissao_id": comissao["id"], "valor": calculo["total_comissao"]}
        )
    
    return comissao


@router.get("/dashboard/comissoes/calcular")
async def calcular_comissao_atual(
    mes: str = None,
    parceiro: dict = Depends(get_current_parceiro)
):
    """
    Calcula a comissão do parceiro para um mês específico.
    Endpoint para visualização, não registra no histórico.
    """
    calculo = await calcular_comissao_parceiro(parceiro["id"], mes)
    return calculo


@router.get("/dashboard/comissoes/historico")
async def get_historico_comissoes(
    parceiro: dict = Depends(get_current_parceiro),
    limit: int = 12
):
    """
    Retorna o histórico de comissões do parceiro.
    Por padrão, retorna os últimos 12 meses.
    """
    comissoes = await db.parceiro_comissoes.find(
        {"parceiro_id": parceiro["id"]},
        {"_id": 0}
    ).sort("mes", -1).limit(limit).to_list(limit)
    
    # Calcular totais
    total_recebido = sum(c["valor_comissao"] for c in comissoes if c.get("status") == "pago")
    total_pendente = sum(c["valor_comissao"] for c in comissoes if c.get("status") in ["pendente", "aprovado"])
    
    return {
        "comissoes": comissoes,
        "total_recebido": round(total_recebido, 2),
        "total_pendente": round(total_pendente, 2),
        "total_geral": round(total_recebido + total_pendente, 2)
    }




async def send_partner_approval_email(parceiro: dict):
    """
    Envia email de aprovação para o parceiro.
    Template EXATO conforme especificação do cliente.
    Registra em notification_logs.
    """
    from routes.notification_logs import create_notification_log, update_notification_status
    
    nome_empresa = parceiro.get("nome_empresa")
    email = parceiro.get("email")
    login_url = "https://nr1social.com.br/login"
    
    subject = "Cadastro aprovado — Núcleo de Empresas Parceiras NR-1 SOCIAL"
    
    body_text = f"""Olá, {nome_empresa}.

Estamos gratos por sua inscrição. Agora sua empresa faz parte do Núcleo de Empresas Parceiras da NR-1 SOCIAL.

O objetivo do Núcleo é promover a indicação de serviços entre empresas (B2B), fortalecendo conexões e oportunidades.

Acesse: {login_url}

Entre no seu dashboard para ver o passo a passo de como indicar a plataforma NR-1 SOCIAL às empresas que você atende e acompanhar o status diretamente pelo painel.

Complete seu cadastro para gerar o link exclusivo da sua empresa. Esse link poderá ser compartilhado dentro do Núcleo e sua empresa aparecerá no dashboard de todas as empresas que usam a plataforma NR-1 SOCIAL.

Atenciosamente,
NR-1 SOCIAL"""
    
    # Criar log de notificação
    log = await create_notification_log(
        type="PARTNER_APPROVED",
        channel="EMAIL",
        to_email=email,
        from_email="contato@nr1.social.br",
        subject=subject,
        body_preview=body_text[:200],
        status="PENDING",
        metadata={"parceiro_id": parceiro.get("id"), "nome_empresa": nome_empresa}
    )
    
    try:
        from email_module import send_email
        
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f8fafc;">
            <div style="background: #0D9488; padding: 20px; text-align: center;">
                <h1 style="color: white; margin: 0;">NR-1 SOCIAL</h1>
            </div>
            <div style="background: white; padding: 30px;">
                <p style="color: #334155; font-size: 16px;">Olá, <strong>{nome_empresa}</strong>.</p>
                
                <p style="color: #334155; font-size: 16px;">
                    Estamos gratos por sua inscrição. Agora sua empresa faz parte do 
                    <strong>Núcleo de Empresas Parceiras da NR-1 SOCIAL</strong>.
                </p>
                
                <p style="color: #334155; font-size: 16px;">
                    O objetivo do Núcleo é promover a indicação de serviços entre empresas (B2B), 
                    fortalecendo conexões e oportunidades.
                </p>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{login_url}" 
                       style="background: #0D9488; color: white; padding: 15px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
                        Acessar Dashboard
                    </a>
                </div>
                
                <p style="color: #334155; font-size: 16px;">
                    Entre no seu dashboard para ver o passo a passo de como indicar a plataforma 
                    NR-1 SOCIAL às empresas que você atende e acompanhar o status diretamente pelo painel.
                </p>
                
                <p style="color: #334155; font-size: 16px;">
                    Complete seu cadastro para gerar o link exclusivo da sua empresa. Esse link poderá 
                    ser compartilhado dentro do Núcleo e sua empresa aparecerá no dashboard de todas 
                    as empresas que usam a plataforma NR-1 SOCIAL.
                </p>
                
                <p style="color: #334155; font-size: 16px; margin-top: 30px;">
                    Atenciosamente,<br>
                    <strong>NR-1 SOCIAL</strong>
                </p>
            </div>
        </div>
        """
        
        await send_email(
            to_email=email,
            to_name=nome_empresa,
            subject=subject,
            html_content=html_content,
            text_content=body_text,
            template_type="partner_approval",
            metadata={"parceiro_id": parceiro.get("id"), "nome_empresa": nome_empresa},
            db=db
        )
        
        # Atualizar log como enviado
        if log:
            await update_notification_status(log["id"], "SENT")
        
        print(f"Email de aprovação enviado para {email}")
        
    except Exception as e:
        # Atualizar log com erro
        if log:
            await update_notification_status(log["id"], "ERROR", str(e))
        print(f"Erro ao enviar email de aprovação: {e}")


async def send_partner_archived_email(parceiro: dict):
    """
    Envia email de arquivamento para o parceiro.
    Template EXATO conforme especificação do cliente.
    Registra em notification_logs.
    """
    from routes.notification_logs import create_notification_log, update_notification_status
    
    nome_empresa = parceiro.get("nome_empresa")
    email = parceiro.get("email")
    
    subject = "Cadastro arquivado — Núcleo de Empresas Parceiras NR-1 SOCIAL"
    
    body_text = f"""Olá, {nome_empresa}.

Seu cadastro ficará com status pendente em nossos arquivos, pois atingimos o número ideal para o seu segmento na sua cidade, para que as indicações sejam mais efetivas.

Se houver alteração e abertura de novas vagas, enviaremos um comunicado.

Atenciosamente,
NR-1 SOCIAL"""
    
    # Criar log de notificação
    log = await create_notification_log(
        type="PARTNER_ARCHIVED",
        channel="EMAIL",
        to_email=email,
        from_email="contato@nr1.social.br",
        subject=subject,
        body_preview=body_text[:200],
        status="PENDING",
        metadata={"parceiro_id": parceiro.get("id"), "nome_empresa": nome_empresa}
    )
    
    try:
        from email_module import send_email
        
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f8fafc;">
            <div style="background: #64748b; padding: 20px; text-align: center;">
                <h1 style="color: white; margin: 0;">NR-1 SOCIAL</h1>
            </div>
            <div style="background: white; padding: 30px;">
                <p style="color: #334155; font-size: 16px;">Olá, <strong>{nome_empresa}</strong>.</p>
                
                <p style="color: #334155; font-size: 16px;">
                    Seu cadastro ficará com status pendente em nossos arquivos, pois atingimos o 
                    número ideal para o seu segmento na sua cidade, para que as indicações sejam 
                    mais efetivas.
                </p>
                
                <p style="color: #334155; font-size: 16px;">
                    Se houver alteração e abertura de novas vagas, enviaremos um comunicado.
                </p>
                
                <p style="color: #334155; font-size: 16px; margin-top: 30px;">
                    Atenciosamente,<br>
                    <strong>NR-1 SOCIAL</strong>
                </p>
            </div>
        </div>
        """
        
        await send_email(
            to_email=email,
            to_name=nome_empresa,
            subject=subject,
            html_content=html_content,
            text_content=body_text,
            template_type="partner_archived",
            metadata={"parceiro_id": parceiro.get("id"), "nome_empresa": nome_empresa},
            db=db
        )
        
        # Atualizar log como enviado
        if log:
            await update_notification_status(log["id"], "SENT")
        
        print(f"Email de arquivamento enviado para {email}")
        
    except Exception as e:
        # Atualizar log com erro
        if log:
            await update_notification_status(log["id"], "ERROR", str(e))
        print(f"Erro ao enviar email de arquivamento: {e}")


# Manter compatibilidade com nome antigo
async def send_partner_rejection_email(parceiro: dict, motivo: str = None):
    """Alias para send_partner_archived_email para compatibilidade."""
    await send_partner_archived_email(parceiro)


async def send_referral_email_with_pdf(
    to_email: str,
    to_name: str,
    empresa_nome: str,
    parceiro_nome: str,
    parceiro_email: str,
    link_referencia: str,
    mensagem_personalizada: str = None,
    indicacao_id: str = None
):
    """
    Envia email de indicação para um cliente potencial com PDF anexo.
    O email é personalizado com os dados do parceiro que indicou.
    """
    import smtplib
    import os
    from email.mime.text import MIMEText
    from email.mime.multipart import MIMEMultipart
    from email.mime.application import MIMEApplication
    
    try:
        # Configurações SMTP
        smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com")
        smtp_port = int(os.environ.get("SMTP_PORT", "587"))
        smtp_user = os.environ.get("SMTP_USER", "")
        smtp_pass = os.environ.get("SMTP_PASS", "")
        from_name = os.environ.get("EMAIL_FROM_NAME", "NR-1 SOCIAL")
        from_address = os.environ.get("EMAIL_FROM_ADDRESS", "")
        app_url = os.environ.get("APP_URL", "https://nr1social.com.br")
        
        if not smtp_user or not smtp_pass:
            print("SMTP não configurado, simulando envio de email")
            return
        
        # Link completo
        link_completo = f"{app_url}{link_referencia}"
        
        # Mensagem personalizada ou padrão
        msg_personalizada = mensagem_personalizada or f"Através de nossa parceria com {parceiro_nome}, gostaríamos de apresentar a plataforma NR-1 SOCIAL para sua empresa."
        
        # Criar email
        msg = MIMEMultipart('mixed')
        msg['Subject'] = f"💼 {parceiro_nome} indica: Conformidade NR-1 para {empresa_nome}"
        msg['From'] = f"{from_name} <{from_address}>"
        msg['To'] = f"{to_name} <{to_email}>"
        msg['Reply-To'] = parceiro_email
        
        # HTML do email
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #0D9488 0%, #0F766E 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">Conformidade NR-1 Simplificada</h1>
                <p style="color: #E0F2F1; margin: 10px 0 0 0;">Telemedicina Empresarial + Saúde Mental</p>
            </div>
            <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px;">
                <p style="color: #334155; font-size: 16px;">Olá, <strong>{to_name}</strong>!</p>
                
                <div style="background: #E0F2F1; border-left: 4px solid #0D9488; padding: 15px; margin: 20px 0;">
                    <p style="color: #0F766E; margin: 0; font-size: 14px;">
                        <strong>{parceiro_nome}</strong> indicou a plataforma NR-1 SOCIAL para sua empresa <strong>{empresa_nome}</strong>.
                    </p>
                </div>
                
                <p style="color: #334155; font-size: 14px;">
                    {msg_personalizada}
                </p>
                
                <h3 style="color: #0D9488; margin-top: 25px;">Por que NR-1 SOCIAL?</h3>
                <ul style="color: #334155; font-size: 14px; line-height: 1.8;">
                    <li>✅ <strong>Conformidade NR-1</strong> garantida com a legislação trabalhista</li>
                    <li>✅ <strong>Telemedicina 24h</strong> para todos os colaboradores</li>
                    <li>✅ <strong>Avaliações de Saúde Mental</strong> com relatórios completos</li>
                    <li>✅ <strong>Canal de Denúncias</strong> anônimo e seguro</li>
                    <li>✅ <strong>Preço acessível:</strong> R$39,70/colaborador/mês</li>
                </ul>
                
                <div style="background: #FEF3C7; border-left: 4px solid #F59E0B; padding: 15px; margin: 20px 0;">
                    <p style="color: #92400E; margin: 0; font-size: 14px;">
                        <strong>🎁 OFERTA ESPECIAL:</strong> Por ter sido indicado por {parceiro_nome}, 
                        sua empresa tem direito a <strong>7 dias grátis</strong> para testar a plataforma!
                    </p>
                </div>
                
                <div style="text-align: center; margin-top: 30px;">
                    <a href="{link_completo}" 
                       style="background: #0D9488; color: white; padding: 15px 40px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
                        Começar Gratuitamente
                    </a>
                </div>
                
                <p style="color: #64748b; font-size: 12px; text-align: center; margin-top: 25px;">
                    Em anexo, você encontra nosso material de apresentação completo.
                </p>
                
                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;">
                
                <p style="color: #64748b; font-size: 12px; text-align: center;">
                    NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1<br>
                    <strong>Indicação de:</strong> {parceiro_nome} ({parceiro_email})
                </p>
            </div>
        </div>
        """
        
        text_content = f"""
Olá, {to_name}!

{parceiro_nome} indicou a plataforma NR-1 SOCIAL para sua empresa {empresa_nome}.

{msg_personalizada}

Por que NR-1 SOCIAL?
✅ Conformidade NR-1 garantida com a legislação trabalhista
✅ Telemedicina 24h para todos os colaboradores
✅ Avaliações de Saúde Mental com relatórios completos
✅ Canal de Denúncias anônimo e seguro
✅ Preço acessível: R$39,90/colaborador/mês

🎁 OFERTA ESPECIAL: Por ter sido indicado por {parceiro_nome}, sua empresa tem direito a 7 dias grátis!

Acesse: {link_completo}

Em anexo, você encontra nosso material de apresentação completo.

---
NR-1 SOCIAL - Telemedicina Empresarial + Conformidade NR-1
Indicação de: {parceiro_nome} ({parceiro_email})
        """
        
        # Anexar conteúdo
        msg_alternative = MIMEMultipart('alternative')
        msg_alternative.attach(MIMEText(text_content, 'plain', 'utf-8'))
        msg_alternative.attach(MIMEText(html_content, 'html', 'utf-8'))
        msg.attach(msg_alternative)
        
        # Anexar PDF
        pdf_path = "/app/backend/static/pdfs/nr1_social_apresentacao.pdf"
        if os.path.exists(pdf_path):
            with open(pdf_path, 'rb') as pdf_file:
                pdf_attachment = MIMEApplication(pdf_file.read(), _subtype='pdf')
                pdf_attachment.add_header(
                    'Content-Disposition', 
                    'attachment', 
                    filename='NR1_SOCIAL_Apresentacao.pdf'
                )
                msg.attach(pdf_attachment)
        
        # Enviar
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
        
        print(f"Email de indicação enviado para {to_email}")
        
        # Registrar no log de emails
        await db.email_logs.insert_one({
            "id": str(uuid.uuid4()),
            "to_email": to_email,
            "to_name": to_name,
            "subject": msg['Subject'],
            "template_type": "partner_referral",
            "status": "sent",
            "metadata": {
                "indicacao_id": indicacao_id,
                "parceiro_nome": parceiro_nome,
                "empresa_indicada": empresa_nome
            },
            "created_at": datetime.now(timezone.utc).isoformat(),
            "sent_at": datetime.now(timezone.utc).isoformat()
        })
        
    except Exception as e:
        print(f"Erro ao enviar email de indicação: {e}")
        # Registrar falha
        await db.email_logs.insert_one({
            "id": str(uuid.uuid4()),
            "to_email": to_email,
            "to_name": to_name,
            "subject": f"Indicação de {parceiro_nome}",
            "template_type": "partner_referral",
            "status": "failed",
            "error_message": str(e),
            "metadata": {
                "indicacao_id": indicacao_id,
                "parceiro_nome": parceiro_nome,
                "empresa_indicada": empresa_nome
            },
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        raise

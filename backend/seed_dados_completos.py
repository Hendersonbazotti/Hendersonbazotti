"""
Script FINAL para criar dados piloto completos
Inclui: Empresas, Parceiros, Representantes com indicações e comissões
"""

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timezone, timedelta
import uuid
import bcrypt
import os
from bson import ObjectId

MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
client = AsyncIOMotorClient(MONGO_URL)
db = client.contabilidade_nr1

SENHA_PADRAO = "Piloto@2026"

def hash_senha(senha: str) -> str:
    return bcrypt.hashpw(senha.encode(), bcrypt.gensalt()).decode()

async def limpar_dados_antigos():
    """Limpa dados conflitantes"""
    print("🗑️ Limpando dados antigos...")
    # Não limpar tudo, apenas dados de parceiros e indicações
    await db.empresas_parceiras.delete_many({"email": {"$regex": "piloto|teste|example"}})
    await db.representantes.delete_many({"email": {"$regex": "piloto|teste"}})
    print("   ✓ Dados antigos removidos")

async def criar_empresa_parceira_piloto():
    """Cria empresa parceira com empresas indicadas"""
    print("\n📊 Criando Empresa Parceira Piloto...")
    
    parceira_id = ObjectId()
    codigo_indicacao = "CONTPILOTO2026"
    senha_hash = hash_senha(SENHA_PADRAO)
    agora = datetime.now(timezone.utc)
    
    # Criar empresa parceira
    parceira = {
        "_id": parceira_id,
        "id": str(parceira_id),
        "nome_empresa": "Contabilidade Piloto Ltda",
        "nome_fantasia": "Contabilidade Piloto",
        "razao_social": "Contabilidade Piloto Ltda ME",
        "cnpj": "12.345.678/0001-90",
        "email": "parceiro@contabilidade-piloto.com",
        "telefone": "(11) 99999-1234",
        "cidade": "São Paulo",
        "estado": "SP",
        "segmento": "Contabilidade",
        "status": "aprovado",
        "ativo": True,
        "codigo": codigo_indicacao,
        "codigo_indicacao": codigo_indicacao,
        "comissao_percentual": 0.25,  # 25% de comissão
        "total_indicacoes": 2,
        "valor_total_gerado": 7500.00,  # R$7.500 gerados
        "senha_texto": SENHA_PADRAO,
        "created_at": agora - timedelta(days=60)
    }
    
    await db.empresas_parceiras.insert_one(parceira)
    
    # Criar usuário para login
    user_parceira_id = ObjectId()
    await db.users.insert_one({
        "_id": user_parceira_id,
        "id": str(user_parceira_id),
        "name": "Admin Contabilidade Piloto",
        "nome": "Admin Contabilidade Piloto",
        "email": "parceiro@contabilidade-piloto.com",
        "password_hash": senha_hash,
        "role": "empresa_parceira",
        "empresa_parceira_id": str(parceira_id),
        "empresa_nome": "Contabilidade Piloto",
        "ativo": True,
        "senha_texto": SENHA_PADRAO,
        "created_at": agora - timedelta(days=60)
    })
    
    print(f"   ✓ Empresa Parceira: parceiro@contabilidade-piloto.com / {SENHA_PADRAO}")
    
    # Vincular empresas indicadas pela parceira
    # A Cooperativa Lar Piloto e Supermercado Piloto foram indicadas por ela
    await db.empresas.update_one(
        {"nome_fantasia": "Cooperativa Lar Piloto"},
        {"$set": {
            "parceiro_codigo": codigo_indicacao,
            "indicado_por": str(parceira_id),
            "indicado_por_nome": "Contabilidade Piloto",
            "valor_contrato_mensal": 5000.00
        }}
    )
    
    await db.empresas.update_one(
        {"nome_fantasia": "Supermercado Piloto"},
        {"$set": {
            "parceiro_codigo": codigo_indicacao,
            "indicado_por": str(parceira_id),
            "indicado_por_nome": "Contabilidade Piloto",
            "valor_contrato_mensal": 2500.00
        }}
    )
    
    print("   ✓ Empresas vinculadas como indicadas")
    
    return str(parceira_id)

async def criar_representante_piloto():
    """Cria representante com empresas indicadas"""
    print("\n👤 Criando Representante Piloto...")
    
    rep_id = ObjectId()
    codigo_indicacao = "REPPILOTO2026"
    senha_hash = hash_senha(SENHA_PADRAO)
    agora = datetime.now(timezone.utc)
    
    representante = {
        "_id": rep_id,
        "id": str(rep_id),
        "nome": "Carlos Representante Piloto",
        "email": "representante@piloto.com.br",
        "telefone": "(11) 98888-5678",
        "cidade": "São Paulo",
        "estado": "SP",
        "status": "aprovado",
        "ativo": True,
        "codigo": codigo_indicacao,
        "codigo_indicacao": codigo_indicacao,
        "comissao_percentual": 0.25,
        "total_indicacoes": 1,
        "valor_total_gerado": 3000.00,
        "senha_texto": SENHA_PADRAO,
        "password_hash": senha_hash,
        "created_at": agora - timedelta(days=45)
    }
    
    await db.representantes.insert_one(representante)
    
    # Criar usuário para login
    user_rep_id = ObjectId()
    await db.users.insert_one({
        "_id": user_rep_id,
        "id": str(user_rep_id),
        "name": "Carlos Representante Piloto",
        "nome": "Carlos Representante Piloto",
        "email": "representante@piloto.com.br",
        "password_hash": senha_hash,
        "role": "representante",
        "representante_id": str(rep_id),
        "ativo": True,
        "senha_texto": SENHA_PADRAO,
        "created_at": agora - timedelta(days=45)
    })
    
    print(f"   ✓ Representante: representante@piloto.com.br / {SENHA_PADRAO}")
    
    # Criar uma empresa indicada pelo representante
    empresa_indicada_id = ObjectId()
    await db.empresas.insert_one({
        "_id": empresa_indicada_id,
        "id": str(empresa_indicada_id),
        "nome_fantasia": "Indústria Piloto",
        "razao_social": "Indústria Piloto Ltda",
        "cnpj": "98.765.432/0001-10",
        "email": "admin@industria-piloto.com",
        "telefone": "(11) 97777-1234",
        "cidade": "São Paulo",
        "estado": "SP",
        "status": "pendente",  # Uma pendente de aprovação
        "representante_codigo": codigo_indicacao,
        "indicado_por": str(rep_id),
        "indicado_por_nome": "Carlos Representante Piloto",
        "valor_contrato_mensal": 3000.00,
        "total_colaboradores": 50,
        "created_at": agora - timedelta(days=5)
    })
    
    # Criar usuário da empresa indicada
    user_empresa_id = ObjectId()
    await db.users.insert_one({
        "_id": user_empresa_id,
        "id": str(user_empresa_id),
        "name": "Admin Indústria Piloto",
        "nome": "Admin Indústria Piloto",
        "email": "admin@industria-piloto.com",
        "password_hash": senha_hash,
        "role": "admin_empresa",
        "empresa_id": str(empresa_indicada_id),
        "empresa_nome": "Indústria Piloto",
        "ativo": True,
        "senha_texto": SENHA_PADRAO,
        "created_at": agora - timedelta(days=5)
    })
    
    print(f"   ✓ Empresa Indicada (pendente): admin@industria-piloto.com / {SENHA_PADRAO}")
    
    return str(rep_id)

async def atualizar_status_empresas():
    """Atualiza status das empresas piloto para correto"""
    print("\n🔄 Atualizando status das empresas...")
    
    # Cooperativa Lar Piloto = ativa
    await db.empresas.update_one(
        {"nome_fantasia": "Cooperativa Lar Piloto"},
        {"$set": {"status": "ativa", "valor_contrato_mensal": 5000.00}}
    )
    
    # Supermercado Piloto = ativa
    await db.empresas.update_one(
        {"nome_fantasia": "Supermercado Piloto"},
        {"$set": {"status": "ativa", "valor_contrato_mensal": 2500.00}}
    )
    
    print("   ✓ Status atualizados")

async def criar_comissoes():
    """Cria registro de comissões para parceiros"""
    print("\n💰 Criando registros de comissões...")
    
    agora = datetime.now(timezone.utc)
    
    # Comissão da Contabilidade Piloto (25% de R$5000 + R$2500 = R$1875/mês)
    for mes in range(3):  # Últimos 3 meses
        data_ref = agora - timedelta(days=30*mes)
        await db.comissoes.insert_one({
            "id": str(uuid.uuid4()),
            "parceiro_tipo": "empresa_parceira",
            "parceiro_codigo": "CONTPILOTO2026",
            "parceiro_nome": "Contabilidade Piloto",
            "mes_referencia": data_ref.strftime("%Y-%m"),
            "valor_base": 7500.00,
            "percentual": 0.25,
            "valor_comissao": 1875.00,
            "status": "pago" if mes > 0 else "pendente",
            "data_pagamento": data_ref if mes > 0 else None,
            "created_at": data_ref
        })
    
    print("   ✓ Comissões criadas")

async def adicionar_senha_texto_usuarios():
    """Adiciona senha_texto para usuários existentes"""
    print("\n🔑 Adicionando senha_texto aos usuários...")
    
    # Atualizar todos os usuários piloto com senha_texto
    result = await db.users.update_many(
        {"email": {"$regex": "piloto|cooperativa|supermercado"}},
        {"$set": {"senha_texto": SENHA_PADRAO}}
    )
    print(f"   ✓ {result.modified_count} usuários atualizados")

async def main():
    print("=" * 50)
    print("  CRIANDO DADOS PILOTO COMPLETOS")
    print("=" * 50)
    
    try:
        await limpar_dados_antigos()
        await criar_empresa_parceira_piloto()
        await criar_representante_piloto()
        await atualizar_status_empresas()
        await criar_comissoes()
        await adicionar_senha_texto_usuarios()
        
        print("\n" + "=" * 50)
        print("  CREDENCIAIS CRIADAS")
        print("=" * 50)
        print(f"""
🔴 ADMIN NR-1 SOCIAL:
   admin@nr1.social / Admin@2026

🟢 EMPRESA PARCEIRA:
   parceiro@contabilidade-piloto.com / {SENHA_PADRAO}
   (2 empresas indicadas: Cooperativa + Supermercado)

🟡 REPRESENTANTE:
   representante@piloto.com.br / {SENHA_PADRAO}
   (1 empresa indicada: Indústria Piloto - pendente)

🔵 EMPRESAS CLIENTES:
   admin@cooperativa.piloto.com / {SENHA_PADRAO} (ativa)
   admin@supermercado.piloto.com / {SENHA_PADRAO} (ativa)
   admin@industria-piloto.com / {SENHA_PADRAO} (pendente)

🟣 PORTAL COLABORADOR:
   colaborador1@empresa.piloto.com / Colab@2026
        """)
        print("=" * 50)
        print("✅ SCRIPT CONCLUÍDO!")
        
    finally:
        client.close()

if __name__ == "__main__":
    asyncio.run(main())

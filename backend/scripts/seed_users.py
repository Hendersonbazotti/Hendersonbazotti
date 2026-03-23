#!/usr/bin/env python3
"""
Seed de Usuários de Produção - NR-1 SOCIAL
Script IDEMPOTENTE: pode rodar múltiplas vezes sem duplicar dados.

Uso:
  cd /app/backend && python scripts/seed_users.py

Requer no .env:
  SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
  SEED_EMPRESA_EMAIL, SEED_EMPRESA_PASSWORD
"""

import os
import sys
import asyncio
from pathlib import Path
from datetime import datetime, timezone

# Adicionar path do backend
sys.path.insert(0, str(Path(__file__).parent.parent))

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
import bcrypt
import uuid

# Carregar .env
load_dotenv(Path(__file__).parent.parent / '.env')


def hash_password(password: str) -> str:
    """Hash password usando bcrypt"""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


async def seed_users():
    """Cria ou atualiza usuários de produção"""
    
    # Verificar variáveis obrigatórias
    required_vars = [
        'SEED_ADMIN_EMAIL', 'SEED_ADMIN_PASSWORD',
        'SEED_EMPRESA_EMAIL', 'SEED_EMPRESA_PASSWORD',
        'MONGO_URL', 'DB_NAME'
    ]
    
    missing = [v for v in required_vars if not os.environ.get(v)]
    if missing:
        print(f"ERRO: Variáveis faltando no .env: {', '.join(missing)}")
        print("\nAdicione as variáveis no arquivo /app/backend/.env")
        sys.exit(1)
    
    # Conectar ao MongoDB
    client = AsyncIOMotorClient(os.environ['MONGO_URL'])
    db = client[os.environ['DB_NAME']]
    
    print("=" * 50)
    print("SEED DE USUARIOS DE PRODUCAO - NR-1 SOCIAL")
    print("=" * 50)
    
    # ========== ADMIN ==========
    admin_email = os.environ['SEED_ADMIN_EMAIL'].lower().strip()
    admin_password = os.environ['SEED_ADMIN_PASSWORD']
    
    if len(admin_password) < 8:
        print("ERRO: SEED_ADMIN_PASSWORD deve ter no minimo 8 caracteres")
        sys.exit(1)
    
    admin_data = {
        "email": admin_email,
        "name": "Administrador NR-1",
        "role": "super_admin",
        "password_hash": hash_password(admin_password),
        "is_active": True,
        "is_production_admin": True,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Upsert: atualiza se existe, cria se não existe
    result = await db.users.update_one(
        {"email": admin_email},
        {
            "$set": admin_data,
            "$setOnInsert": {
                "id": f"admin-{uuid.uuid4().hex[:8]}",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
        },
        upsert=True
    )
    
    if result.upserted_id:
        print(f"\n[ADMIN] CRIADO: {admin_email}")
    else:
        print(f"\n[ADMIN] ATUALIZADO: {admin_email}")
    print(f"  Role: super_admin")
    print(f"  Painel: NR-1 SOCIAL (Admin)")
    
    # ========== EMPRESA ==========
    empresa_email = os.environ['SEED_EMPRESA_EMAIL'].lower().strip()
    empresa_password = os.environ['SEED_EMPRESA_PASSWORD']
    
    if len(empresa_password) < 8:
        print("ERRO: SEED_EMPRESA_PASSWORD deve ter no minimo 8 caracteres")
        sys.exit(1)
    
    # Criar tenant_id para empresa teste
    tenant_id = "empresa-prod-teste"
    
    empresa_data = {
        "email": empresa_email,
        "name": "RH Empresa Teste",
        "role": "empresa",
        "empresa_id": tenant_id,
        "tenant_id": tenant_id,
        "password_hash": hash_password(empresa_password),
        "is_active": True,
        "is_production_test": True,
        "allowed_panel": "empresa",
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    result = await db.users.update_one(
        {"email": empresa_email},
        {
            "$set": empresa_data,
            "$setOnInsert": {
                "id": f"empresa-{uuid.uuid4().hex[:8]}",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
        },
        upsert=True
    )
    
    if result.upserted_id:
        print(f"\n[EMPRESA] CRIADO: {empresa_email}")
    else:
        print(f"\n[EMPRESA] ATUALIZADO: {empresa_email}")
    print(f"  Role: empresa")
    print(f"  Painel: Painel Empresa")
    print(f"  Tenant: {tenant_id}")
    
    # Criar empresa no MongoDB se não existir
    await db.empresas.update_one(
        {"tenant_id": tenant_id},
        {
            "$set": {
                "name": "Empresa Teste Producao",
                "is_active": True,
                "is_test": True,
                "updated_at": datetime.now(timezone.utc).isoformat()
            },
            "$setOnInsert": {
                "id": tenant_id,
                "tenant_id": tenant_id,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
        },
        upsert=True
    )
    print(f"\n[TENANT] Empresa criada/atualizada: {tenant_id}")
    
    # ========== LIMPAR PLACEHOLDERS ==========
    # Remover usuários placeholder criados anteriormente
    deleted = await db.users.delete_many({
        "email": {"$regex": "PLACEHOLDER", "$options": "i"}
    })
    if deleted.deleted_count > 0:
        print(f"\n[LIMPEZA] {deleted.deleted_count} usuario(s) placeholder removido(s)")
    
    print("\n" + "=" * 50)
    print("SEED CONCLUIDO COM SUCESSO!")
    print("=" * 50)
    print("\nProximo passo: Testar login no navegador")
    print(f"  Admin: {admin_email} -> aba 'NR-1 SOCIAL'")
    print(f"  Empresa: {empresa_email} -> aba 'Painel Empresa'")
    
    client.close()


if __name__ == "__main__":
    asyncio.run(seed_users())

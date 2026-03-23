#!/usr/bin/env python3
"""
Script para criar 50 colaboradores reais para Cooperativa Lar
Inclui também os 8 usuários do sistema conforme solicitado:
- 1 Admin (acesso total) - já criado como João Carlos Silva
- 3 Gestores (assinaturas de planos)
- 1 Auditor (visualização)
- 1 Ouvidor
- 2 RH
"""

import asyncio
import os
import uuid
from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorClient
import random
import bcrypt

# Configurações
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "contabilidade_nr1")
EMPRESA_ID = "4dd9d5be-d5c2-4b95-a676-b29891fb0470"

# IDs dos setores criados
SETORES = {
    "Administrativo": "269bbb82-bbc5-4c09-937a-127e93b5d486",
    "Produção": "a376a304-f67d-4321-aace-bd37fb672e64",
    "Logística": "fa34627a-8575-4d95-828c-1f2f808da85d",
    "Comercial": "5a13329f-3a23-43c0-b65b-077e8a52ac04",
    "Recursos Humanos": "c6e78735-b798-4ff1-a52a-869633f2a2cb"
}

# Nomes brasileiros reais
NOMES_MASCULINOS = [
    "João", "Pedro", "Carlos", "José", "Antonio", "Paulo", "Lucas", "Marcos",
    "Rafael", "Fernando", "Roberto", "Ricardo", "Eduardo", "Bruno", "Diego",
    "Gustavo", "André", "Márcio", "Rodrigo", "Leandro"
]

NOMES_FEMININOS = [
    "Maria", "Ana", "Juliana", "Fernanda", "Camila", "Patricia", "Luciana",
    "Adriana", "Carla", "Sandra", "Mariana", "Vanessa", "Renata", "Tatiana",
    "Cristina", "Beatriz", "Amanda", "Larissa", "Priscila", "Daniela"
]

SOBRENOMES = [
    "Silva", "Santos", "Oliveira", "Souza", "Rodrigues", "Ferreira", "Alves",
    "Pereira", "Lima", "Gomes", "Costa", "Ribeiro", "Martins", "Carvalho",
    "Almeida", "Lopes", "Soares", "Fernandes", "Vieira", "Barbosa"
]

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def gerar_cpf():
    """Gera CPF válido formatado"""
    cpf = [random.randint(0, 9) for _ in range(9)]
    for _ in range(2):
        val = sum([(len(cpf) + 1 - i) * v for i, v in enumerate(cpf)]) % 11
        cpf.append(11 - val if val > 1 else 0)
    return f"{cpf[0]}{cpf[1]}{cpf[2]}.{cpf[3]}{cpf[4]}{cpf[5]}.{cpf[6]}{cpf[7]}{cpf[8]}-{cpf[9]}{cpf[10]}"

def gerar_telefone():
    """Gera telefone celular"""
    ddd = random.choice(["45", "41", "42", "43", "44", "46"])
    return f"({ddd}) 9{random.randint(1000, 9999)}-{random.randint(1000, 9999)}"

async def criar_colaboradores(db):
    """Cria 50 colaboradores distribuídos pelos setores"""
    print("\n" + "="*60)
    print("CRIANDO 50 COLABORADORES PARA COOPERATIVA LAR")
    print("="*60)
    
    # Distribuição por setor (10 cada)
    distribuicao = {
        "Administrativo": 10,
        "Produção": 12,
        "Logística": 10,
        "Comercial": 10,
        "Recursos Humanos": 8
    }
    
    # Buscar turnos e cargos
    turnos = await db.nr1_shifts.find({"company_id": EMPRESA_ID}, {"_id": 0}).to_list(10)
    cargos = await db.nr1_roles.find({"company_id": EMPRESA_ID}, {"_id": 0}).to_list(10)
    
    turno_ids = [t["id"] for t in turnos]
    cargo_ids = [c["id"] for c in cargos]
    
    print(f"Turnos disponíveis: {len(turno_ids)}")
    print(f"Cargos disponíveis: {len(cargo_ids)}")
    
    colaboradores_criados = []
    contador = 0
    
    for setor_nome, qtd in distribuicao.items():
        setor_id = SETORES[setor_nome]
        
        for i in range(qtd):
            contador += 1
            sexo = random.choice(["M", "F"])
            nome = random.choice(NOMES_MASCULINOS if sexo == "M" else NOMES_FEMININOS)
            sobrenome1 = random.choice(SOBRENOMES)
            sobrenome2 = random.choice(SOBRENOMES)
            nome_completo = f"{nome} {sobrenome1} {sobrenome2}"
            
            # Email baseado no nome
            email = f"{nome.lower()}.{sobrenome1.lower()}{contador}@cooperativalar.com.br"
            
            colaborador = {
                "id": str(uuid.uuid4()),
                "empresa_id": EMPRESA_ID,
                "tenant_id": EMPRESA_ID,
                "nome": nome_completo,
                "cpf": gerar_cpf(),
                "email": email,
                "telefone": gerar_telefone(),
                "sexo": sexo,
                "setor_id": setor_id,
                "setor_nome": setor_nome,
                "turno_id": random.choice(turno_ids) if turno_ids else None,
                "cargo_id": random.choice(cargo_ids) if cargo_ids else None,
                "data_admissao": f"202{random.randint(0,5)}-{random.randint(1,12):02d}-{random.randint(1,28):02d}",
                "status": "ativo",
                "cadastro_completo": True,
                "is_active": True,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            
            await db.colaboradores.update_one(
                {"id": colaborador["id"]},
                {"$set": colaborador},
                upsert=True
            )
            
            colaboradores_criados.append(colaborador)
        
        print(f"✓ {setor_nome}: {qtd} colaboradores criados")
    
    # Atualizar contagem nos setores
    for setor_nome, setor_id in SETORES.items():
        count = distribuicao.get(setor_nome, 0)
        await db.nr1_departments.update_one(
            {"id": setor_id},
            {"$set": {"employee_count": count}}
        )
    
    print(f"\n✅ Total: {len(colaboradores_criados)} colaboradores criados")
    return colaboradores_criados


async def criar_usuarios_sistema(db):
    """
    Cria os 8 usuários do sistema conforme solicitado:
    - 1 Admin (já existe como João Carlos Silva)
    - 3 Gestores
    - 1 Auditor
    - 1 Ouvidor
    - 2 RH
    """
    print("\n" + "="*60)
    print("CRIANDO USUÁRIOS DO SISTEMA")
    print("="*60)
    
    usuarios = [
        # Gestores (3)
        {
            "nome": "Carlos Eduardo Mendes",
            "email": "gestor.producao@cooperativalar.com.br",
            "role": "gestor",
            "cargo": "Gerente de Produção",
            "setor": "Produção"
        },
        {
            "nome": "Patricia Almeida Costa",
            "email": "gestor.logistica@cooperativalar.com.br",
            "role": "gestor",
            "cargo": "Gerente de Logística",
            "setor": "Logística"
        },
        {
            "nome": "Roberto Ferreira Lima",
            "email": "gestor.comercial@cooperativalar.com.br",
            "role": "gestor",
            "cargo": "Gerente Comercial",
            "setor": "Comercial"
        },
        # Auditor (1)
        {
            "nome": "Mariana Santos Vieira",
            "email": "auditor@cooperativalar.com.br",
            "role": "auditor_readonly",
            "cargo": "Auditora",
            "setor": "Administrativo"
        },
        # Ouvidor (1)
        {
            "nome": "Fernando Oliveira Souza",
            "email": "ouvidor@cooperativalar.com.br",
            "role": "ouvidor",
            "cargo": "Ouvidor",
            "setor": "Recursos Humanos"
        },
        # RH adicional (2)
        {
            "nome": "Juliana Ribeiro Martins",
            "email": "rh.assistente@cooperativalar.com.br",
            "role": "rh",
            "cargo": "Analista de RH",
            "setor": "Recursos Humanos"
        },
        {
            "nome": "Bruno Carvalho Santos",
            "email": "rh.treinamento@cooperativalar.com.br",
            "role": "rh",
            "cargo": "Coordenador de Treinamento",
            "setor": "Recursos Humanos"
        }
    ]
    
    senha_padrao = "Lar2024@!"
    
    for user_data in usuarios:
        user = {
            "id": str(uuid.uuid4()),
            "email": user_data["email"],
            "name": user_data["nome"],
            "password_hash": hash_password(senha_padrao),
            "role": user_data["role"],
            "empresa_id": EMPRESA_ID,
            "tenant_id": EMPRESA_ID,
            "cargo": user_data["cargo"],
            "setor": user_data["setor"],
            "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.users.update_one(
            {"email": user["email"]},
            {"$set": user},
            upsert=True
        )
        
        print(f"✓ {user_data['role'].upper()}: {user_data['nome']} ({user_data['email']})")
    
    print(f"\n✅ {len(usuarios)} usuários criados")
    print(f"   Senha padrão: {senha_padrao}")


async def main():
    print("\n" + "="*60)
    print("🚀 SEED COOPERATIVA LAR - DADOS REAIS")
    print("="*60)
    
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    
    try:
        colaboradores = await criar_colaboradores(db)
        await criar_usuarios_sistema(db)
        
        print("\n" + "="*60)
        print("✅ SEED CONCLUÍDO COM SUCESSO!")
        print("="*60)
        print(f"\nEmpresa: Cooperativa Lar")
        print(f"Colaboradores: 50")
        print(f"Usuários do sistema: 8 (incluindo o admin original)")
        print("\nCredenciais de acesso:")
        print("  - Admin: rh@cooperativalar.com.br / Lar2024@!")
        print("  - Gestores: gestor.producao@..., gestor.logistica@..., gestor.comercial@...")
        print("  - Auditor: auditor@cooperativalar.com.br")
        print("  - Ouvidor: ouvidor@cooperativalar.com.br")
        print("  - RH: rh.assistente@..., rh.treinamento@...")
        print("\n")
        
    except Exception as e:
        print(f"\n❌ Erro: {e}")
        import traceback
        traceback.print_exc()
        raise
    finally:
        client.close()


if __name__ == "__main__":
    asyncio.run(main())

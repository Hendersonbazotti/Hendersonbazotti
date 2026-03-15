"""
Script para criar empresa de teste completa para o fluxo de assinatura de Plano de Ação NR-1

Cria:
1. Admin geral da plataforma
2. Empresa com setores e responsáveis configurados
3. Campanha NR-1 com respostas
4. Colaboradores no Portal (incluindo responsáveis de setor)
"""

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
import hashlib
import uuid
from datetime import datetime, timezone, timedelta
import random
import bcrypt
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Conexão com o banco
client = None
db = None

def hash_password(password: str) -> str:
    """Hash password using bcrypt (same as auth.py)"""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def generate_id():
    return str(uuid.uuid4())

async def init_db():
    global client, db
    load_dotenv()
    mongo_url = os.environ.get('MONGO_URL')
    db_name = os.environ.get('DB_NAME', 'nr1social_db')
    print(f"Conectando ao banco: {db_name}")
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    return db

async def criar_admin():
    """Criar admin geral da plataforma"""
    admin_id = generate_id()
    admin = {
        "id": admin_id,
        "email": "admin@nr1.social",
        "password": hash_password("Admin@2026"),
        "name": "Administrador Geral",
        "role": "super_admin",
        "panel_type": "admin",
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.delete_many({"email": "admin@nr1.social"})
    await db.users.insert_one(admin)
    print(f"✅ Admin criado: admin@nr1.social / Admin@2026")
    return admin_id

async def criar_empresa():
    """Criar empresa de demonstração"""
    empresa_id = generate_id()
    empresa = {
        "id": empresa_id,
        "name": "Cooperativa Agropecuária Exemplo",
        "razao_social": "Cooperativa Agropecuária Exemplo Ltda",
        "cnpj": "12.345.678/0001-90",
        "email": "contato@cooperativa-exemplo.com.br",
        "telefone": "(44) 3333-4444",
        "cidade": "Maringá",
        "estado": "PR",
        "cep": "87000-000",
        "endereco": "Av. Brasil, 1000",
        "is_active": True,
        "plano": "completo",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.empresas.delete_many({})
    await db.empresas.insert_one(empresa)
    print(f"✅ Empresa criada: {empresa['name']} (ID: {empresa_id})")
    return empresa_id

async def criar_usuario_empresa(empresa_id):
    """Criar usuário admin da empresa"""
    user_id = generate_id()
    user = {
        "id": user_id,
        "email": "rh@cooperativa-exemplo.com.br",
        "password": hash_password("Rh@2026!"),
        "name": "Gestor de RH",
        "role": "empresa",
        "panel_type": "empresa",
        "empresa_id": empresa_id,
        "tenant_id": empresa_id,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.delete_many({"email": "rh@cooperativa-exemplo.com.br"})
    await db.users.insert_one(user)
    print(f"✅ Usuário empresa criado: rh@cooperativa-exemplo.com.br / Rh@2026!")
    return user_id

async def criar_setores(empresa_id):
    """Criar setores com responsáveis"""
    setores = [
        {
            "name": "Produção",
            "responsavel": {
                "nome": "Carlos Silva",
                "cpf": "111.222.333-44",
                "email": "carlos.silva@cooperativa-exemplo.com.br"
            },
            "employee_count": 25
        },
        {
            "name": "Administrativo",
            "responsavel": {
                "nome": "Maria Santos",
                "cpf": "222.333.444-55",
                "email": "maria.santos@cooperativa-exemplo.com.br"
            },
            "employee_count": 10
        },
        {
            "name": "Logística",
            "responsavel": {
                "nome": "João Oliveira",
                "cpf": "333.444.555-66",
                "email": "joao.oliveira@cooperativa-exemplo.com.br"
            },
            "employee_count": 15
        }
    ]
    
    setor_ids = []
    await db.nr1_departments.delete_many({"company_id": empresa_id})
    
    for setor_data in setores:
        setor_id = generate_id()
        setor = {
            "id": setor_id,
            "company_id": empresa_id,
            "name": setor_data["name"],
            "employee_count": setor_data["employee_count"],
            "responsavel": setor_data["responsavel"],
            "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.nr1_departments.insert_one(setor)
        setor_ids.append({"id": setor_id, **setor_data})
        print(f"  ✅ Setor criado: {setor_data['name']} - Responsável: {setor_data['responsavel']['nome']}")
    
    return setor_ids

async def criar_turno(empresa_id):
    """Criar turno padrão"""
    turno_id = generate_id()
    turno = {
        "id": turno_id,
        "company_id": empresa_id,
        "name": "Comercial",
        "start_time": "08:00",
        "end_time": "18:00",
        "employee_count": 50,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.nr1_shifts.delete_many({"company_id": empresa_id})
    await db.nr1_shifts.insert_one(turno)
    print(f"  ✅ Turno criado: {turno['name']}")
    return turno_id

async def criar_campanha(empresa_id):
    """Criar campanha NR-1 ativa"""
    campaign_id = generate_id()
    campaign = {
        "id": campaign_id,
        "company_id": empresa_id,
        "name": "Avaliação NR-1 - Março 2026",
        "description": "Avaliação de riscos psicossociais",
        "start_date": (datetime.now(timezone.utc) - timedelta(days=30)).isoformat(),
        "end_date": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "status": "active",
        "is_anonymous": True,
        "allow_multiple_responses": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.nr1_campaigns.delete_many({"company_id": empresa_id})
    await db.nr1_campaigns.insert_one(campaign)
    print(f"✅ Campanha criada: {campaign['name']}")
    return campaign_id

async def criar_respostas(empresa_id, campaign_id, setores, turno_id):
    """Criar respostas simuladas para a campanha"""
    
    # Perguntas do questionário NR-1
    perguntas = [
        "Q01", "Q02", "Q03", "Q04", "Q05", "Q06", "Q07", "Q08", "Q09", "Q10",
        "Q11", "Q12", "Q13", "Q14", "Q15", "Q16", "Q17", "Q18", "Q19", "Q20",
        "Q21", "Q22", "Q23", "Q24", "Q25", "Q26", "Q27"
    ]
    
    await db.nr1_responses.delete_many({"campaign_id": campaign_id})
    
    total_respostas = 0
    for setor in setores:
        # Criar respostas para simular diferentes níveis de risco
        num_respostas = setor["employee_count"]
        
        # Setor Produção: risco alto (respostas mais negativas)
        # Setor Administrativo: risco baixo (respostas mais positivas)
        # Setor Logística: risco médio
        
        base_score = {
            "Produção": 3.5,      # Mais alto = mais risco
            "Administrativo": 1.5, # Mais baixo = menos risco
            "Logística": 2.5      # Médio
        }.get(setor["name"], 2.5)
        
        for i in range(num_respostas):
            response_id = generate_id()
            respostas = {}
            
            for q in perguntas:
                # Variação aleatória em torno do base_score
                valor = max(1, min(5, int(base_score + random.uniform(-1, 1))))
                respostas[q] = valor
            
            # Calcular score total
            total_score = sum(respostas.values())
            max_score = len(perguntas) * 5
            percentage = (total_score / max_score) * 100
            
            response = {
                "id": response_id,
                "campaign_id": campaign_id,
                "company_id": empresa_id,
                "department_id": setor["id"],
                "shift_id": turno_id,
                "responses": respostas,
                "total_score": total_score,
                "max_score": max_score,
                "percentage": percentage,
                "is_anonymous": True,
                "submitted_at": (datetime.now(timezone.utc) - timedelta(days=random.randint(1, 25))).isoformat(),
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            
            await db.nr1_responses.insert_one(response)
            total_respostas += 1
    
    print(f"✅ Respostas criadas: {total_respostas} respostas")
    return total_respostas

async def criar_colaboradores_portal(empresa_id, setores):
    """Criar colaboradores no portal, incluindo responsáveis"""
    
    await db.portal_colaboradores.delete_many({"empresa_id": empresa_id})
    
    colaboradores_criados = []
    
    for setor in setores:
        resp = setor["responsavel"]
        
        # Criar responsável do setor como colaborador no portal
        colab_id = generate_id()
        colaborador = {
            "id": colab_id,
            "email": resp["email"],
            "senha": hash_password("Colab@2026"),
            "nome_completo": resp["nome"],
            "cpf": resp["cpf"].replace(".", "").replace("-", ""),
            "empresa_id": empresa_id,
            "setor_id": setor["id"],
            "department_id": setor["id"],
            "cargo": f"Responsável {setor['name']}",
            "is_responsavel_setor": True,
            "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.portal_colaboradores.insert_one(colaborador)
        colaboradores_criados.append(colaborador)
        print(f"  ✅ Colaborador (Responsável): {resp['nome']} - {resp['email']}")
        
        # Criar alguns colaboradores normais do setor
        for i in range(3):
            colab_id = generate_id()
            nome = f"Colaborador {setor['name']} {i+1}"
            email = f"colab{i+1}.{setor['name'].lower()}@cooperativa-exemplo.com.br"
            
            colaborador = {
                "id": colab_id,
                "email": email,
                "senha": hash_password("Colab@2026"),
                "nome_completo": nome,
                "cpf": f"{random.randint(100,999)}.{random.randint(100,999)}.{random.randint(100,999)}-{random.randint(10,99)}".replace(".", "").replace("-", ""),
                "empresa_id": empresa_id,
                "setor_id": setor["id"],
                "department_id": setor["id"],
                "cargo": "Colaborador",
                "is_responsavel_setor": False,
                "is_active": True,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            
            await db.portal_colaboradores.insert_one(colaborador)
            colaboradores_criados.append(colaborador)
    
    print(f"✅ Total de colaboradores criados no portal: {len(colaboradores_criados)}")
    return colaboradores_criados

async def main():
    print("\n" + "="*60)
    print("🚀 CRIANDO EMPRESA DE TESTE PARA FLUXO DE ASSINATURA")
    print("="*60 + "\n")
    
    await init_db()
    
    # Limpar tudo primeiro
    print("🗑️ Limpando banco de dados...")
    collections = await db.list_collection_names()
    for col in collections:
        await db[col].delete_many({})
    print("✅ Banco limpo\n")
    
    # Criar dados
    await criar_admin()
    empresa_id = await criar_empresa()
    await criar_usuario_empresa(empresa_id)
    
    print("\n📂 Criando estrutura organizacional...")
    setores = await criar_setores(empresa_id)
    turno_id = await criar_turno(empresa_id)
    
    print("\n📊 Criando campanha e respostas NR-1...")
    campaign_id = await criar_campanha(empresa_id)
    await criar_respostas(empresa_id, campaign_id, setores, turno_id)
    
    print("\n👥 Criando colaboradores no Portal...")
    await criar_colaboradores_portal(empresa_id, setores)
    
    print("\n" + "="*60)
    print("✅ EMPRESA DE TESTE CRIADA COM SUCESSO!")
    print("="*60)
    print("\n📧 CREDENCIAIS:")
    print("-" * 40)
    print("🔑 Admin Plataforma:")
    print("   Email: admin@nr1.social")
    print("   Senha: Admin@2026")
    print("   Painel: NR-1 SOCIAL (Admin)")
    print()
    print("🏢 Empresa (RH):")
    print("   Email: rh@cooperativa-exemplo.com.br")
    print("   Senha: Rh@2026!")
    print("   Painel: Painel Empresa")
    print()
    print("👤 Colaboradores (Portal):")
    print("   Responsável Produção: carlos.silva@cooperativa-exemplo.com.br")
    print("   Responsável Administrativo: maria.santos@cooperativa-exemplo.com.br")
    print("   Responsável Logística: joao.oliveira@cooperativa-exemplo.com.br")
    print("   Senha (todos): Colab@2026")
    print("   Painel: Portal do Colaborador")
    print()
    print("📝 PARA TESTAR O FLUXO:")
    print("-" * 40)
    print("1. Login como RH (rh@cooperativa-exemplo.com.br)")
    print("2. Acesse: Campanha Avaliação de Ris... no menu")
    print("3. Clique em um setor para ver o Plano de Ação Visual")
    print("4. Clique em 'Enviar para Responsável Assinar'")
    print("5. O documento aparecerá em 'Documentos em Trânsito'")
    print("6. Login no Portal como responsável do setor")
    print("7. Veja e assine o documento pendente")
    print("="*60 + "\n")

if __name__ == "__main__":
    asyncio.run(main())

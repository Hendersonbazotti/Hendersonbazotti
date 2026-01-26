import asyncio
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent / 'backend'))

from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv
import bcrypt
from datetime import datetime, timezone
import uuid

# Load environment variables
env_path = Path(__file__).parent.parent / 'backend' / '.env'
load_dotenv(env_path)

mongo_url = os.environ['MONGO_URL']
db_name = os.environ['DB_NAME']

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

async def seed_database():
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    print("🌱 Iniciando seed do banco de dados...")
    
    # Clear existing data
    await db.users.delete_many({})
    await db.representantes.delete_many({})
    await db.contabilidades.delete_many({})
    await db.empresas.delete_many({})
    await db.treinamentos.delete_many({})
    
    print("✓ Dados antigos removidos")
    
    # Create Admin User
    admin_id = str(uuid.uuid4())
    admin_user = {
        "id": admin_id,
        "email": "admin@nr1.com.br",
        "password_hash": hash_password("admin123"),
        "name": "Administrador Master",
        "role": "admin",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(admin_user)
    print("✓ Admin criado: admin@nr1.com.br / admin123")
    
    # Create Representante
    rep_id = str(uuid.uuid4())
    rep = {
        "id": rep_id,
        "name": "João Silva - Representante SP",
        "email": "rep@nr1.com.br",
        "phone": "(11) 98765-4321",
        "region": "São Paulo",
        "commission_rate": 0.10,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.representantes.insert_one(rep)
    
    rep_user = {
        "id": str(uuid.uuid4()),
        "email": "rep@nr1.com.br",
        "password_hash": hash_password("rep123"),
        "name": "João Silva - Representante SP",
        "role": "representante",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(rep_user)
    print("✓ Representante criado: rep@nr1.com.br / rep123")
    
    # Create Contabilidades
    contabilidades = []
    for i in range(3):
        cont_id = str(uuid.uuid4())
        cont = {
            "id": cont_id,
            "name": f"Contabilidade Exemplo {i+1}",
            "email": f"contab{i+1}@example.com",
            "phone": f"(11) 3000-{1000+i}",
            "cnpj": f"12.345.678/0001-{10+i:02d}",
            "city": "São Paulo",
            "state": "SP",
            "rep_id": rep_id,
            "status": "ativa" if i == 0 else ("proposta" if i == 1 else "reuniao"),
            "commission_rate": 0.15,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.contabilidades.insert_one(cont)
        contabilidades.append(cont)
        
        # Create user for contabilidade
        cont_user = {
            "id": str(uuid.uuid4()),
            "email": cont["email"],
            "password_hash": hash_password("cont123"),
            "name": cont["name"],
            "role": "contabilidade",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(cont_user)
    
    print(f"✓ {len(contabilidades)} Contabilidades criadas")
    print("  - contab1@example.com / cont123")
    print("  - contab2@example.com / cont123")
    print("  - contab3@example.com / cont123")
    
    # Create Empresas
    empresas_names = [
        "Tech Solutions Ltda",
        "Indústria ABC S.A.",
        "Comércio XYZ",
        "Serviços Master",
        "Construtora Delta"
    ]
    
    for i, name in enumerate(empresas_names):
        empresa = {
            "id": str(uuid.uuid4()),
            "name": name,
            "cnpj": f"98.765.432/0001-{20+i:02d}",
            "city": "São Paulo",
            "state": "SP",
            "employees_count": ["ate_30", "31_150", "151_500"][i % 3],
            "sectors": ["Administrativo", "Produção", "Comercial"],
            "shifts": ["Dia", "Noite"],
            "cont_id": contabilidades[i % len(contabilidades)]["id"],
            "rep_id": rep_id,
            "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.empresas.insert_one(empresa)
    
    print(f"✓ {len(empresas_names)} Empresas criadas")
    
    # Create Treinamentos (12 gestores + 12 colaboradores)
    treinamentos_gestores = [
        "Módulo 1: Introdução à NR-1",
        "Módulo 2: Gerenciamento de Riscos Psicossociais",
        "Módulo 3: Identificação de Fatores de Estresse",
        "Módulo 4: Comunicação Efetiva",
        "Módulo 5: Liderança e Bem-Estar",
        "Módulo 6: Prevenção de Burnout",
        "Módulo 7: Cultura Organizacional Saudável",
        "Módulo 8: Resolução de Conflitos",
        "Módulo 9: Monitoramento e Avaliação",
        "Módulo 10: Compliance e Legislação",
        "Módulo 11: Casos Práticos",
        "Módulo 12: Certificação Final"
    ]
    
    treinamentos_colaboradores = [
        "Módulo 1: Bem-vindo ao Treinamento NR-1",
        "Módulo 2: Seus Direitos e Deveres",
        "Módulo 3: Identificando Riscos no Trabalho",
        "Módulo 4: Saúde Mental no Trabalho",
        "Módulo 5: Equilíbrio Vida-Trabalho",
        "Módulo 6: Comunicação com Gestores",
        "Módulo 7: Lidando com o Estresse",
        "Módulo 8: Trabalho em Equipe",
        "Módulo 9: Segurança no Ambiente de Trabalho",
        "Módulo 10: Quando Buscar Ajuda",
        "Módulo 11: Seus Recursos de Suporte",
        "Módulo 12: Avaliação Final"
    ]
    
    for i, title in enumerate(treinamentos_gestores):
        treino = {
            "id": str(uuid.uuid4()),
            "title": title,
            "video_url": f"https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            "tipo": "gestores",
            "order": i + 1,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.treinamentos.insert_one(treino)
    
    for i, title in enumerate(treinamentos_colaboradores):
        treino = {
            "id": str(uuid.uuid4()),
            "title": title,
            "video_url": f"https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            "tipo": "colaboradores",
            "order": i + 1,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.treinamentos.insert_one(treino)
    
    print("✓ 24 Treinamentos criados (12 gestores + 12 colaboradores)")
    
    print("\n✅ Seed concluído com sucesso!")
    print("\n📝 Credenciais de Teste:")
    print("   Admin: admin@nr1.com.br / admin123")
    print("   Representante: rep@nr1.com.br / rep123")
    print("   Contabilidade: contab1@example.com / cont123")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_database())

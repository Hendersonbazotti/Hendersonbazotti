"""
Script para popular a empresa demo com dados completos e realistas
Cria um ambiente demonstrativo rico para apresentação aos clientes
"""

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timezone, timedelta
import uuid
import random
import os

# Configuração
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "contabilidade_nr1")

# ============ CONSTANTES DA EMPRESA DEMO ============

DEMO_COMPANY_ID = "demo-empresa-001"
DEMO_COMPANY_NAME = "Tech Solutions Brasil Ltda"
DEMO_CNPJ = "12.345.678/0001-90"

# Usuário demo para login
DEMO_USER_EMAIL = "demo@nr1.social"
DEMO_USER_PASSWORD_HASH = "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.S7/hNiIQYy.qi6"  # Demo123!

# ============ DADOS DOS SETORES ============

SETORES = [
    {"nome": "Produção", "descricao": "Área de produção industrial"},
    {"nome": "Comercial", "descricao": "Vendas e relacionamento com clientes"},
    {"nome": "Administrativo", "descricao": "Gestão administrativa geral"},
    {"nome": "Logística", "descricao": "Logística e distribuição"},
    {"nome": "Financeiro", "descricao": "Controle financeiro e contábil"},
    {"nome": "Recursos Humanos", "descricao": "Gestão de pessoas"},
    {"nome": "Tecnologia da Informação", "descricao": "Infraestrutura e sistemas"},
    {"nome": "Qualidade", "descricao": "Controle de qualidade"},
    {"nome": "Manutenção", "descricao": "Manutenção preventiva e corretiva"},
    {"nome": "Atendimento ao Cliente", "descricao": "Suporte e SAC"}
]

# ============ DADOS DOS CARGOS ============

CARGOS = [
    {"nome": "Analista", "nivel": "pleno"},
    {"nome": "Assistente", "nivel": "junior"},
    {"nome": "Coordenador", "nivel": "senior"},
    {"nome": "Gerente", "nivel": "gestao"},
    {"nome": "Diretor", "nivel": "diretoria"},
    {"nome": "Operador", "nivel": "operacional"},
    {"nome": "Técnico", "nivel": "tecnico"},
    {"nome": "Supervisor", "nivel": "supervisao"},
    {"nome": "Especialista", "nivel": "senior"},
    {"nome": "Auxiliar", "nivel": "junior"}
]

# ============ NOMES BRASILEIROS ============

NOMES = [
    "Ana Paula", "Carlos Eduardo", "Maria Fernanda", "João Pedro", "Lucas Gabriel",
    "Juliana Cristina", "Rafael Augusto", "Camila Beatriz", "Bruno Henrique", "Patricia Souza",
    "Ricardo Oliveira", "Daniela Santos", "Felipe Costa", "Amanda Lima", "Rodrigo Almeida",
    "Larissa Pereira", "Thiago Ribeiro", "Beatriz Carvalho", "Gustavo Nunes", "Mariana Gomes",
    "Eduardo Martins", "Carolina Araújo", "Leonardo Silva", "Isabela Fernandes", "Matheus Rocha",
    "Renata Barros", "Gabriel Mendes", "Vanessa Cardoso", "Diego Machado", "Priscila Vieira"
]

SOBRENOMES = [
    "Silva", "Santos", "Oliveira", "Souza", "Rodrigues", "Ferreira", "Almeida",
    "Pereira", "Lima", "Gomes", "Costa", "Ribeiro", "Martins", "Carvalho"
]

# ============ FUNÇÕES AUXILIARES ============

def gerar_cpf():
    """Gera CPF fictício formatado"""
    nums = [random.randint(0, 9) for _ in range(11)]
    return f"{nums[0]}{nums[1]}{nums[2]}.{nums[3]}{nums[4]}{nums[5]}.{nums[6]}{nums[7]}{nums[8]}-{nums[9]}{nums[10]}"

def gerar_telefone():
    """Gera telefone fictício"""
    ddd = random.choice(["11", "21", "31", "41", "51"])
    num = random.randint(90000000, 99999999)
    return f"({ddd}) 9{num}"

def data_passada(dias_atras_max=365):
    """Gera data aleatória no passado"""
    dias = random.randint(1, dias_atras_max)
    return datetime.now(timezone.utc) - timedelta(days=dias)

def data_futura(dias_frente_max=30):
    """Gera data aleatória no futuro"""
    dias = random.randint(1, dias_frente_max)
    return datetime.now(timezone.utc) + timedelta(days=dias)


# ============ CRIAÇÃO DE DADOS ============

async def criar_empresa_demo(db):
    """Cria ou atualiza a empresa demo"""
    empresa = {
        "id": DEMO_COMPANY_ID,
        "name": DEMO_COMPANY_NAME,
        "razao_social": DEMO_COMPANY_NAME,
        "cnpj": DEMO_CNPJ,
        "email": "contato@techsolutions.com.br",
        "telefone": "(11) 3333-4444",
        "endereco": "Av. Paulista, 1000",
        "cidade": "São Paulo",
        "estado": "SP",
        "cep": "01310-100",
        "is_demo": True,
        "is_active": True,
        "status": "active",
        "setup_paid": True,
        "is_trial": False,
        "created_at": datetime.now(timezone.utc) - timedelta(days=365),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.empresas.update_one(
        {"id": DEMO_COMPANY_ID},
        {"$set": empresa},
        upsert=True
    )
    print(f"✅ Empresa demo criada: {DEMO_COMPANY_NAME}")
    return empresa


async def criar_usuario_demo(db):
    """Cria usuário demo para login"""
    user = {
        "id": f"user-demo-001",
        "email": DEMO_USER_EMAIL,
        "password": DEMO_USER_PASSWORD_HASH,
        "name": "Usuário Demonstração",
        "role": "empresa",
        "empresa_id": DEMO_COMPANY_ID,
        "tenant_id": DEMO_COMPANY_ID,
        "is_demo": True,
        "is_active": True,
        "is_trial": False,
        "must_change_password": False,
        "created_at": datetime.now(timezone.utc) - timedelta(days=365),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.users.update_one(
        {"email": DEMO_USER_EMAIL},
        {"$set": user},
        upsert=True
    )
    print(f"✅ Usuário demo criado: {DEMO_USER_EMAIL}")
    return user


async def criar_setores(db):
    """Cria setores da empresa demo"""
    setores_ids = []
    
    for i, setor in enumerate(SETORES):
        setor_id = f"setor-demo-{i+1:03d}"
        setor_doc = {
            "id": setor_id,
            "empresa_id": DEMO_COMPANY_ID,
            "nome": setor["nome"],
            "descricao": setor["descricao"],
            "is_active": True,
            "colaboradores_count": random.randint(10, 25),
            "created_at": datetime.now(timezone.utc) - timedelta(days=300)
        }
        
        await db.setores.update_one(
            {"id": setor_id},
            {"$set": setor_doc},
            upsert=True
        )
        setores_ids.append(setor_id)
    
    print(f"✅ {len(SETORES)} setores criados")
    return setores_ids


async def criar_cargos(db):
    """Cria cargos da empresa demo"""
    cargos_ids = []
    
    for i, cargo in enumerate(CARGOS):
        cargo_id = f"cargo-demo-{i+1:03d}"
        cargo_doc = {
            "id": cargo_id,
            "empresa_id": DEMO_COMPANY_ID,
            "nome": cargo["nome"],
            "nivel": cargo["nivel"],
            "is_active": True,
            "created_at": datetime.now(timezone.utc) - timedelta(days=300)
        }
        
        await db.cargos.update_one(
            {"id": cargo_id},
            {"$set": cargo_doc},
            upsert=True
        )
        cargos_ids.append(cargo_id)
    
    print(f"✅ {len(CARGOS)} cargos criados")
    return cargos_ids


async def criar_colaboradores(db, setores_ids, cargos_ids):
    """Cria colaboradores fictícios"""
    colaboradores = []
    
    for i in range(160):  # 160 colaboradores
        nome = random.choice(NOMES)
        sobrenome = random.choice(SOBRENOMES)
        nome_completo = f"{nome} {sobrenome}"
        
        colab_id = f"colab-demo-{i+1:03d}"
        colab = {
            "id": colab_id,
            "empresa_id": DEMO_COMPANY_ID,
            "nome": nome_completo,
            "email": f"{nome.lower().replace(' ', '.')}.{sobrenome.lower()}@techsolutions.com.br",
            "cpf": gerar_cpf(),
            "telefone": gerar_telefone(),
            "setor_id": random.choice(setores_ids),
            "cargo_id": random.choice(cargos_ids),
            "data_admissao": data_passada(1000).isoformat(),
            "is_active": True,
            "is_demo": True,
            "created_at": datetime.now(timezone.utc) - timedelta(days=random.randint(30, 365))
        }
        
        await db.colaboradores.update_one(
            {"id": colab_id},
            {"$set": colab},
            upsert=True
        )
        colaboradores.append(colab)
    
    print(f"✅ {len(colaboradores)} colaboradores criados")
    return colaboradores


async def criar_gestores(db, setores_ids):
    """Cria gestores para os setores"""
    gestores = []
    
    for i, setor_id in enumerate(setores_ids):
        nome = random.choice(NOMES)
        sobrenome = random.choice(SOBRENOMES)
        
        gestor_id = f"gestor-demo-{i+1:03d}"
        gestor = {
            "id": gestor_id,
            "empresa_id": DEMO_COMPANY_ID,
            "nome": f"{nome} {sobrenome}",
            "email": f"gestor.{sobrenome.lower()}@techsolutions.com.br",
            "setor_id": setor_id,
            "role": "gestor",
            "is_active": True,
            "is_demo": True,
            "created_at": datetime.now(timezone.utc) - timedelta(days=200)
        }
        
        await db.gestores.update_one(
            {"id": gestor_id},
            {"$set": gestor},
            upsert=True
        )
        gestores.append(gestor)
    
    print(f"✅ {len(gestores)} gestores criados")
    return gestores


async def criar_campanhas(db):
    """Cria campanhas de exemplo"""
    campanhas_data = [
        {
            "titulo": "Pesquisa de Clima Organizacional 2025",
            "descricao": "Avaliação anual do clima e satisfação dos colaboradores",
            "tipo": "pesquisa_clima",
            "status": "finalizada",
            "participacao": 94.5
        },
        {
            "titulo": "Avaliação de Riscos Psicossociais - NR-1",
            "descricao": "Identificação de fatores de risco psicossocial conforme NR-1",
            "tipo": "avaliacao_nr1",
            "status": "ativa",
            "participacao": 67.3
        },
        {
            "titulo": "Janeiro Branco - Saúde Mental",
            "descricao": "Campanha de conscientização sobre saúde mental",
            "tipo": "campanha_saude",
            "status": "ativa",
            "participacao": 82.1
        },
        {
            "titulo": "SIPAT 2025 - Segurança no Trabalho",
            "descricao": "Semana Interna de Prevenção de Acidentes",
            "tipo": "sipat",
            "status": "agendada",
            "participacao": 0
        },
        {
            "titulo": "Avaliação de Desempenho Q4 2024",
            "descricao": "Avaliação trimestral de desempenho",
            "tipo": "avaliacao_desempenho",
            "status": "finalizada",
            "participacao": 98.2
        }
    ]
    
    for i, camp in enumerate(campanhas_data):
        camp_id = f"campanha-demo-{i+1:03d}"
        campanha = {
            "id": camp_id,
            "empresa_id": DEMO_COMPANY_ID,
            "titulo": camp["titulo"],
            "descricao": camp["descricao"],
            "tipo": camp["tipo"],
            "status": camp["status"],
            "taxa_participacao": camp["participacao"],
            "total_convidados": 160,
            "total_respostas": int(160 * camp["participacao"] / 100),
            "data_inicio": data_passada(60).isoformat(),
            "data_fim": data_futura(30).isoformat() if camp["status"] != "finalizada" else data_passada(10).isoformat(),
            "is_demo": True,
            "created_at": datetime.now(timezone.utc) - timedelta(days=60)
        }
        
        await db.campanhas.update_one(
            {"id": camp_id},
            {"$set": campanha},
            upsert=True
        )
    
    print(f"✅ {len(campanhas_data)} campanhas criadas")


async def criar_noticias(db):
    """Cria notícias e comunicados"""
    noticias_data = [
        {
            "titulo": "Tech Solutions é certificada Great Place to Work 2025",
            "resumo": "Pelo terceiro ano consecutivo, somos reconhecidos como uma das melhores empresas para trabalhar.",
            "conteudo": "É com grande orgulho que anunciamos nossa certificação GPTW pelo terceiro ano consecutivo..."
        },
        {
            "titulo": "Novo programa de telemedicina disponível",
            "resumo": "Todos os colaboradores agora têm acesso gratuito à telemedicina 24h.",
            "conteudo": "A partir deste mês, disponibilizamos acesso ilimitado à telemedicina para todos os colaboradores e dependentes..."
        },
        {
            "titulo": "Confraternização de fim de ano - Fotos disponíveis",
            "resumo": "Confira as fotos da nossa festa de confraternização de fim de ano.",
            "conteudo": "Foi uma noite especial de celebração das conquistas de 2024. Confira as fotos no portal..."
        },
        {
            "titulo": "Semana de Integração - Novos Colaboradores",
            "resumo": "Damos as boas-vindas aos 15 novos integrantes do nosso time.",
            "conteudo": "Nesta semana recebemos 15 novos colaboradores que passaram pelo programa de integração..."
        },
        {
            "titulo": "Atualização do refeitório corporativo",
            "resumo": "Novo cardápio saudável e opções vegetarianas disponíveis.",
            "conteudo": "Atendendo às sugestões da pesquisa de clima, reformulamos o cardápio do refeitório..."
        },
        {
            "titulo": "Meta de vendas Q4 superada em 15%",
            "resumo": "Time comercial atinge resultados recordes no último trimestre.",
            "conteudo": "Parabenizamos toda a equipe comercial pelo excelente desempenho no Q4 2024..."
        }
    ]
    
    for i, noticia in enumerate(noticias_data):
        noticia_id = f"noticia-demo-{i+1:03d}"
        doc = {
            "id": noticia_id,
            "empresa_id": DEMO_COMPANY_ID,
            "titulo": noticia["titulo"],
            "resumo": noticia["resumo"],
            "conteudo": noticia["conteudo"],
            "status": "publicada",
            "visualizacoes": random.randint(50, 160),
            "is_demo": True,
            "created_at": data_passada(60),
            "published_at": data_passada(55)
        }
        
        await db.noticias.update_one(
            {"id": noticia_id},
            {"$set": doc},
            upsert=True
        )
    
    print(f"✅ {len(noticias_data)} notícias criadas")


async def criar_politicas(db):
    """Cria políticas e comunicados de exemplo"""
    now = datetime.now(timezone.utc)
    
    politicas_data = [
        {
            "title": "Política de Prevenção ao Assédio",
            "policy_type": "policy",
            "description": "Política institucional para prevenção de assédio moral e sexual no ambiente de trabalho",
            "status": "published",
            "requires_ack": True,
            "ack_count": 142
        },
        {
            "title": "Código de Conduta Ética",
            "policy_type": "policy",
            "description": "Diretrizes de conduta ética para todos os colaboradores",
            "status": "published",
            "requires_ack": True,
            "ack_count": 158
        },
        {
            "title": "Comunicado: Janeiro Branco 2025",
            "policy_type": "notice",
            "description": "Campanha de conscientização sobre saúde mental",
            "status": "published",
            "requires_ack": True,
            "ack_count": 145
        },
        {
            "title": "Política de Home Office",
            "policy_type": "policy",
            "description": "Regras e diretrizes para trabalho remoto",
            "status": "published",
            "requires_ack": True,
            "ack_count": 89
        },
        {
            "title": "Regulamento Interno de TI",
            "policy_type": "policy",
            "description": "Normas para uso de recursos de tecnologia",
            "status": "draft",
            "requires_ack": False,
            "ack_count": 0
        }
    ]
    
    for i, pol in enumerate(politicas_data):
        policy_id = f"policy-demo-{i+1:03d}"
        doc = {
            "id": policy_id,
            "tenant_id": DEMO_COMPANY_ID,
            "empresa_id": DEMO_COMPANY_ID,
            "title": pol["title"],
            "policy_type": pol["policy_type"],
            "description": pol["description"],
            "content": f"<h2>{pol['title']}</h2><p>Este documento estabelece as diretrizes e normas referentes a {pol['title'].lower()}.</p>",
            "status": pol["status"],
            "requires_ack": pol["requires_ack"],
            "ack_deadline_days": 7,
            "is_demo": True,
            "created_at": (now - timedelta(days=random.randint(30, 90))).isoformat(),
            "published_at": (now - timedelta(days=random.randint(10, 30))).isoformat() if pol["status"] == "published" else None,
            "updated_at": now.isoformat()
        }
        
        await db.policies.update_one(
            {"id": policy_id},
            {"$set": doc},
            upsert=True
        )
        
        # Criar aceites para políticas publicadas
        if pol["status"] == "published" and pol["requires_ack"]:
            colaboradores = await db.colaboradores.find(
                {"empresa_id": DEMO_COMPANY_ID},
                {"_id": 0, "id": 1, "nome": 1}
            ).to_list(160)
            
            for j, colab in enumerate(colaboradores[:pol["ack_count"]]):
                ack_id = f"ack-{policy_id}-{colab['id']}"
                ack_doc = {
                    "id": ack_id,
                    "policy_id": policy_id,
                    "employee_id": colab["id"],
                    "employee_name": colab["nome"],
                    "tenant_id": DEMO_COMPANY_ID,
                    "status": "acknowledged",
                    "acknowledged_at": (now - timedelta(days=random.randint(1, 20))).isoformat(),
                    "is_demo": True,
                    "created_at": now.isoformat()
                }
                await db.policy_acks.update_one(
                    {"id": ack_id},
                    {"$set": ack_doc},
                    upsert=True
                )
    
    print(f"✅ {len(politicas_data)} políticas criadas")


async def criar_treinamentos(db):
    """Cria treinamentos de exemplo"""
    treinamentos_data = [
        {"titulo": "NR-1 para Gestores - Módulo 1", "duracao": 30, "concluidos": 42},
        {"titulo": "NR-1 para Gestores - Módulo 2", "duracao": 30, "concluidos": 38},
        {"titulo": "NR-1 para Gestores - Módulo 3", "duracao": 30, "concluidos": 35},
        {"titulo": "Comunicação Não-Violenta", "duracao": 45, "concluidos": 89},
        {"titulo": "Gestão de Conflitos", "duracao": 40, "concluidos": 67},
        {"titulo": "Liderança Situacional", "duracao": 35, "concluidos": 28},
        {"titulo": "Primeiros Socorros", "duracao": 60, "concluidos": 155},
        {"titulo": "Prevenção de Assédio", "duracao": 25, "concluidos": 158},
        {"titulo": "LGPD na Prática", "duracao": 30, "concluidos": 142},
        {"titulo": "Ergonomia no Trabalho", "duracao": 20, "concluidos": 160}
    ]
    
    for i, treino in enumerate(treinamentos_data):
        treino_id = f"treinamento-demo-{i+1:03d}"
        doc = {
            "id": treino_id,
            "empresa_id": DEMO_COMPANY_ID,
            "titulo": treino["titulo"],
            "descricao": f"Treinamento sobre {treino['titulo'].lower()}",
            "duracao_minutos": treino["duracao"],
            "total_concluidos": treino["concluidos"],
            "total_colaboradores": 160,
            "status": "ativo",
            "is_demo": True,
            "created_at": data_passada(180)
        }
        
        await db.treinamentos.update_one(
            {"id": treino_id},
            {"$set": doc},
            upsert=True
        )
    
    print(f"✅ {len(treinamentos_data)} treinamentos criados")


async def criar_reunioes(db):
    """Cria reuniões e atas"""
    reunioes_data = [
        {"titulo": "Reunião Mensal de Gestores", "tipo": "gestao"},
        {"titulo": "Comitê de Segurança do Trabalho", "tipo": "seguranca"},
        {"titulo": "Análise de Resultados NR-1", "tipo": "nr1"},
        {"titulo": "Planejamento Estratégico 2025", "tipo": "planejamento"},
        {"titulo": "Feedback da Pesquisa de Clima", "tipo": "clima"},
        {"titulo": "Reunião CIPA", "tipo": "cipa"}
    ]
    
    for i, reuniao in enumerate(reunioes_data):
        reuniao_id = f"reuniao-demo-{i+1:03d}"
        doc = {
            "id": reuniao_id,
            "empresa_id": DEMO_COMPANY_ID,
            "titulo": reuniao["titulo"],
            "tipo": reuniao["tipo"],
            "data": data_passada(30 * (i + 1)).isoformat(),
            "participantes": random.randint(5, 15),
            "status": "realizada",
            "tem_ata": True,
            "is_demo": True,
            "created_at": data_passada(30 * (i + 1))
        }
        
        await db.reunioes.update_one(
            {"id": reuniao_id},
            {"$set": doc},
            upsert=True
        )
    
    print(f"✅ {len(reunioes_data)} reuniões criadas")


async def criar_evidencias(db):
    """Cria evidências assinadas"""
    evidencias_data = [
        {"titulo": "Termo de Ciência NR-1", "tipo": "termo", "assinados": 158},
        {"titulo": "Política de Segurança da Informação", "tipo": "politica", "assinados": 160},
        {"titulo": "Código de Conduta", "tipo": "codigo", "assinados": 160},
        {"titulo": "Termo de Confidencialidade", "tipo": "termo", "assinados": 155},
        {"titulo": "Declaração de Saúde Ocupacional", "tipo": "declaracao", "assinados": 147},
        {"titulo": "Ata de Reunião CIPA - Janeiro/2025", "tipo": "ata", "assinados": 12},
        {"titulo": "Plano de Ação - Setor Produção", "tipo": "plano", "assinados": 8}
    ]
    
    for i, evidencia in enumerate(evidencias_data):
        evidencia_id = f"evidencia-demo-{i+1:03d}"
        doc = {
            "id": evidencia_id,
            "empresa_id": DEMO_COMPANY_ID,
            "titulo": evidencia["titulo"],
            "tipo": evidencia["tipo"],
            "total_assinados": evidencia["assinados"],
            "total_pendentes": 160 - evidencia["assinados"] if evidencia["assinados"] < 160 else 0,
            "status": "ativa",
            "is_demo": True,
            "created_at": data_passada(90)
        }
        
        await db.evidencias.update_one(
            {"id": evidencia_id},
            {"$set": doc},
            upsert=True
        )
    
    print(f"✅ {len(evidencias_data)} evidências criadas")


async def criar_notificacoes_portal(db):
    """Cria notificações do portal do colaborador"""
    notificacoes = [
        {"titulo": "Bem-vindo ao Portal do Colaborador!", "tipo": "boas_vindas"},
        {"titulo": "Nova campanha disponível para resposta", "tipo": "campanha"},
        {"titulo": "Seu certificado está disponível", "tipo": "certificado"},
        {"titulo": "Avaliação pendente de resposta", "tipo": "avaliacao"},
        {"titulo": "Novo comunicado da empresa", "tipo": "comunicado"}
    ]
    
    for i, notif in enumerate(notificacoes):
        notif_id = f"notif-portal-demo-{i+1:03d}"
        doc = {
            "id": notif_id,
            "empresa_id": DEMO_COMPANY_ID,
            "titulo": notif["titulo"],
            "tipo": notif["tipo"],
            "lida": random.choice([True, False]),
            "is_demo": True,
            "created_at": data_passada(7)
        }
        
        await db.notificacoes_portal.update_one(
            {"id": notif_id},
            {"$set": doc},
            upsert=True
        )
    
    print(f"✅ {len(notificacoes)} notificações do portal criadas")


async def criar_certificados(db):
    """Cria certificados de treinamento"""
    certificados_data = [
        {"titulo": "Certificado NR-1 - Módulo Completo", "emitidos": 35},
        {"titulo": "Certificado de Integração", "emitidos": 160},
        {"titulo": "Certificado NR-12 - Máquinas e Equipamentos", "emitidos": 45},
        {"titulo": "Certificado Prevenção de Assédio", "emitidos": 158},
        {"titulo": "Certificado LGPD", "emitidos": 142}
    ]
    
    for i, cert in enumerate(certificados_data):
        cert_id = f"certificado-demo-{i+1:03d}"
        doc = {
            "id": cert_id,
            "empresa_id": DEMO_COMPANY_ID,
            "titulo": cert["titulo"],
            "total_emitidos": cert["emitidos"],
            "status": "ativo",
            "is_demo": True,
            "created_at": data_passada(120)
        }
        
        await db.certificados.update_one(
            {"id": cert_id},
            {"$set": doc},
            upsert=True
        )
    
    print(f"✅ {len(certificados_data)} certificados criados")


# ============ NOVA SEÇÃO: CAMPANHAS NR-1 COM DADOS COMPLETOS ============

NR1_CAMPAIGN_ID = "nr1-camp-demo-001"

async def criar_campanha_nr1_completa(db, setores_ids, colaboradores):
    """
    Cria uma campanha NR-1 completa com:
    - Campanha finalizada
    - Respostas de colaboradores
    - Resultados por setor calculados
    - Resultado geral da empresa
    """
    now = datetime.now(timezone.utc)
    
    # 1. Criar a campanha NR-1
    campanha = {
        "id": NR1_CAMPAIGN_ID,
        "company_id": DEMO_COMPANY_ID,
        "tenant_id": DEMO_COMPANY_ID,
        "name": "Avaliação de Riscos Psicossociais NR-1 - 2025",
        "description": "Avaliação anual de riscos psicossociais conforme NR-1",
        "status": "closed",  # encerrada
        "type": "avaliacao_nr1",
        "start_date": (now - timedelta(days=45)).isoformat(),
        "end_date": (now - timedelta(days=15)).isoformat(),
        "total_employees": 160,
        "total_responses": 142,
        "participation_rate": 88.75,
        "is_demo": True,
        "created_at": (now - timedelta(days=50)).isoformat(),
        "updated_at": (now - timedelta(days=15)).isoformat()
    }
    
    await db.nr1_campaigns.update_one(
        {"id": NR1_CAMPAIGN_ID},
        {"$set": campanha},
        upsert=True
    )
    print(f"✅ Campanha NR-1 criada: {campanha['name']}")
    
    # 2. Criar respostas para cada colaborador (142 de 160)
    # As 15 perguntas padrão do questionário NR-1 (escala 1-5)
    respondentes = random.sample(colaboradores, 142)
    
    for colab in respondentes:
        # Gerar respostas baseadas no setor (alguns setores terão risco maior)
        setor_id = colab.get("setor_id", "")
        
        # Setores com maior risco (simular problemas)
        if "setor-demo-001" in setor_id or "setor-demo-004" in setor_id:  # Produção e Logística
            base_score = random.uniform(3.0, 4.5)  # Risco alto
        elif "setor-demo-003" in setor_id or "setor-demo-009" in setor_id:  # Administrativo e Manutenção
            base_score = random.uniform(2.5, 3.8)  # Risco médio
        else:
            base_score = random.uniform(1.5, 3.0)  # Risco baixo
        
        # Gerar respostas para as 15 perguntas
        answers = {}
        total_score = 0
        for q in range(1, 16):
            # Adicionar variação aleatória
            score = max(1, min(5, int(base_score + random.uniform(-1.5, 1.5))))
            answers[f"q{q}"] = score
            total_score += score
        
        resposta = {
            "id": f"resp-demo-{colab['id']}",
            "campaign_id": NR1_CAMPAIGN_ID,
            "company_id": DEMO_COMPANY_ID,
            "employee_id": colab["id"],
            "department_id": colab.get("setor_id"),
            "setor": colab.get("setor_id"),
            "answers": answers,
            "total_score": total_score,
            "risk_level": "high" if total_score > 50 else "medium" if total_score > 35 else "low",
            "submitted_at": (now - timedelta(days=random.randint(15, 40))).isoformat(),
            "is_demo": True,
            "created_at": (now - timedelta(days=random.randint(15, 40))).isoformat()
        }
        
        await db.nr1_responses.update_one(
            {"id": resposta["id"]},
            {"$set": resposta},
            upsert=True
        )
    
    print(f"✅ {len(respondentes)} respostas NR-1 criadas")
    
    # 3. Calcular e criar resultados por setor
    setor_results = []
    setor_names = {
        "setor-demo-001": "Produção",
        "setor-demo-002": "Comercial",
        "setor-demo-003": "Administrativo",
        "setor-demo-004": "Logística",
        "setor-demo-005": "Financeiro",
        "setor-demo-006": "Recursos Humanos",
        "setor-demo-007": "Tecnologia da Informação",
        "setor-demo-008": "Qualidade",
        "setor-demo-009": "Manutenção",
        "setor-demo-010": "Atendimento ao Cliente"
    }
    
    for setor_id in setores_ids:
        # Contar colaboradores e respostas do setor
        colabs_setor = [c for c in colaboradores if c.get("setor_id") == setor_id]
        resps_setor = [c for c in respondentes if c.get("setor_id") == setor_id]
        
        total_setor = len(colabs_setor)
        resp_setor = len(resps_setor)
        
        # Verificar regra de anonimato (mínimo 5 respostas)
        if resp_setor >= 5:
            # Calcular score médio do setor
            if setor_id in ["setor-demo-001", "setor-demo-004"]:
                score = random.uniform(65, 82)
                faixa = "alto"
                fatores = [
                    "Sobrecarga de trabalho elevada",
                    "Pressão por metas",
                    "Jornada excessiva"
                ]
            elif setor_id in ["setor-demo-003", "setor-demo-009"]:
                score = random.uniform(45, 64)
                faixa = "médio"
                fatores = [
                    "Falta de autonomia",
                    "Comunicação deficiente"
                ]
            else:
                score = random.uniform(20, 44)
                faixa = "baixo"
                fatores = []
            
            anonimato_ok = True
            motivo = None
        else:
            score = None
            faixa = None
            fatores = []
            anonimato_ok = False
            motivo = "Setor com menos de 5 respostas não entra no relatório por anonimato"
        
        result = {
            "id": f"sr-demo-{setor_id}",
            "campaign_id": NR1_CAMPAIGN_ID,
            "empresa_id": DEMO_COMPANY_ID,
            "setor_id": setor_id,
            "setor_nome": setor_names.get(setor_id, setor_id),
            "total_colaboradores_setor": total_setor,
            "total_respondentes_setor": resp_setor,
            "taxa_participacao_setor": round((resp_setor / total_setor * 100) if total_setor > 0 else 0, 1),
            "score_setor": round(score, 1) if score else None,
            "faixa_risco_setor": faixa,
            "fatores_criticos": fatores,
            "anonimato_ok": anonimato_ok,
            "motivo_anonimato": motivo,
            "is_demo": True,
            "created_at": (now - timedelta(days=14)).isoformat()
        }
        
        await db.nr1_sector_results.update_one(
            {"id": result["id"]},
            {"$set": result},
            upsert=True
        )
        setor_results.append(result)
    
    print(f"✅ {len(setor_results)} resultados de setor criados")
    
    # 4. Criar resultado consolidado da empresa
    setores_com_anonimato = [s for s in setor_results if s["anonimato_ok"]]
    scores_validos = [s["score_setor"] for s in setores_com_anonimato if s["score_setor"]]
    
    media_empresa = sum(scores_validos) / len(scores_validos) if scores_validos else 0
    
    company_result = {
        "id": f"cr-demo-{DEMO_COMPANY_ID}",
        "campaign_id": NR1_CAMPAIGN_ID,
        "empresa_id": DEMO_COMPANY_ID,
        "media_risco_empresa": round(media_empresa, 1),
        "faixa_risco_empresa": "alto" if media_empresa >= 60 else "médio" if media_empresa >= 40 else "baixo",
        "total_setores": len(setor_results),
        "setores_com_anonimato_ok": len(setores_com_anonimato),
        "setores_insuficientes_anonimato": len(setor_results) - len(setores_com_anonimato),
        "setores_alto_risco": len([s for s in setores_com_anonimato if s["faixa_risco_setor"] == "alto"]),
        "setores_medio_risco": len([s for s in setores_com_anonimato if s["faixa_risco_setor"] == "médio"]),
        "setores_baixo_risco": len([s for s in setores_com_anonimato if s["faixa_risco_setor"] == "baixo"]),
        "taxa_participacao_geral": 88.75,
        "min_respostas_anonimato": 5,
        "is_demo": True,
        "created_at": (now - timedelta(days=14)).isoformat()
    }
    
    await db.nr1_company_results.update_one(
        {"id": company_result["id"]},
        {"$set": company_result},
        upsert=True
    )
    print(f"✅ Resultado consolidado da empresa criado (Risco: {company_result['faixa_risco_empresa']})")
    
    return campanha


async def criar_high_risk_sectors(db, setores_ids):
    """
    Cria registros de setores de alto risco para a página de Setores de Risco
    """
    now = datetime.now(timezone.utc)
    
    high_risk_data = [
        {
            "setor_id": "setor-demo-001",
            "setor_name": "Produção",
            "risk_level": "critico",
            "risk_score": 78,
            "employee_count": 25,
            "response_count": 22
        },
        {
            "setor_id": "setor-demo-004",
            "setor_name": "Logística",
            "risk_level": "alto",
            "risk_score": 68,
            "employee_count": 18,
            "response_count": 16
        },
        {
            "setor_id": "setor-demo-009",
            "setor_name": "Manutenção",
            "risk_level": "alto",
            "risk_score": 62,
            "employee_count": 12,
            "response_count": 10
        }
    ]
    
    for item in high_risk_data:
        doc = {
            "id": f"hrs-demo-{item['setor_id']}",
            "sector_id": item["setor_id"],
            "sector_name": item["setor_name"],
            "company_id": DEMO_COMPANY_ID,
            "round_id": NR1_CAMPAIGN_ID,
            "round_name": "Avaliação NR-1 2025",
            "risk_level": item["risk_level"],
            "risk_score": item["risk_score"],
            "employee_count": item["employee_count"],
            "response_count": item["response_count"],
            "has_preventive_plan": random.choice([True, False]),
            "preventive_plan_id": f"plan-demo-{item['setor_id']}" if random.choice([True, False]) else None,
            "is_demo": True,
            "created_at": (now - timedelta(days=14)).isoformat()
        }
        
        await db.high_risk_sectors.update_one(
            {"id": doc["id"]},
            {"$set": doc},
            upsert=True
        )
    
    print(f"✅ {len(high_risk_data)} setores de alto risco criados")


async def criar_planos_acao(db, setores_ids):
    """
    Cria planos de ação para os setores de alto risco
    """
    now = datetime.now(timezone.utc)
    
    planos = [
        {
            "setor_id": "setor-demo-001",
            "setor_name": "Produção",
            "nivel_risco": "alto",
            "acoes": [
                {"id": "acao_001", "titulo": "Rodízio de Tarefas", "status": "em_andamento"},
                {"id": "acao_002", "titulo": "Ginástica Laboral", "status": "concluida"},
                {"id": "acao_003", "titulo": "Reunião de Feedback", "status": "pendente"}
            ]
        },
        {
            "setor_id": "setor-demo-004",
            "setor_name": "Logística",
            "nivel_risco": "alto",
            "acoes": [
                {"id": "acao_004", "titulo": "Otimização de Rotas", "status": "concluida"},
                {"id": "acao_005", "titulo": "Treinamento de Ergonomia", "status": "em_andamento"}
            ]
        },
        {
            "setor_id": "setor-demo-009",
            "setor_name": "Manutenção",
            "nivel_risco": "moderado",
            "acoes": [
                {"id": "acao_006", "titulo": "Check-list de Segurança", "status": "concluida"},
                {"id": "acao_007", "titulo": "Pausas Programadas", "status": "pendente"}
            ]
        }
    ]
    
    for plano in planos:
        plano_id = f"plano-demo-{plano['setor_id']}"
        doc = {
            "id": plano_id,
            "empresa_id": DEMO_COMPANY_ID,
            "campaign_id": NR1_CAMPAIGN_ID,
            "setor_id": plano["setor_id"],
            "setor_name": plano["setor_name"],
            "nivel_risco": plano["nivel_risco"],
            "acoes": plano["acoes"],
            "status": "ativo",
            "is_demo": True,
            "created_at": (now - timedelta(days=10)).isoformat(),
            "updated_at": now.isoformat()
        }
        
        await db.planos_acao_nr1.update_one(
            {"id": plano_id},
            {"$set": doc},
            upsert=True
        )
    
    print(f"✅ {len(planos)} planos de ação criados")


async def criar_evidencias_documentos(db):
    """
    Cria documentos de evidência para a Central de Evidências
    """
    now = datetime.now(timezone.utc)
    
    documentos = [
        {
            "type": "ata",
            "title": "Ata de Reunião - Comitê NR-1 Janeiro/2025",
            "description": "Reunião mensal do comitê de segurança do trabalho",
            "status": "signed",
            "required_signatures": 5,
            "completed_signatures": 5
        },
        {
            "type": "plano_acao",
            "title": "Plano de Ação - Setor Produção",
            "description": "Plano de mitigação de riscos psicossociais",
            "status": "signed",
            "required_signatures": 3,
            "completed_signatures": 3
        },
        {
            "type": "relatorio",
            "title": "Relatório de Risco Psicossocial - Q4/2024",
            "description": "Análise completa dos riscos identificados",
            "status": "signed",
            "required_signatures": 2,
            "completed_signatures": 2
        },
        {
            "type": "politica",
            "title": "Política de Prevenção ao Assédio",
            "description": "Política institucional atualizada",
            "status": "signed",
            "required_signatures": 1,
            "completed_signatures": 1
        },
        {
            "type": "lista_presenca",
            "title": "Lista de Presença - Treinamento NR-1 Gestores",
            "description": "Participantes do treinamento obrigatório",
            "status": "signed",
            "required_signatures": 15,
            "completed_signatures": 15
        },
        {
            "type": "evidencia_campanha",
            "title": "Ciência da Campanha Janeiro Branco",
            "description": "Registro de ciência dos colaboradores",
            "status": "partially_signed",
            "required_signatures": 160,
            "completed_signatures": 142
        },
        {
            "type": "dossie",
            "title": "Dossiê Completo - Avaliação NR-1 2025",
            "description": "Compilação de todas as evidências da avaliação",
            "status": "draft",
            "required_signatures": 0,
            "completed_signatures": 0
        }
    ]
    
    for i, doc in enumerate(documentos):
        doc_id = f"evid-demo-{i+1:03d}"
        evidence = {
            "id": doc_id,
            "empresa_id": DEMO_COMPANY_ID,
            "company_id": DEMO_COMPANY_ID,  # Para compatibilidade com endpoint de dossiê
            "campaign_id": NR1_CAMPAIGN_ID,  # Para o endpoint de dossiê da campanha
            "type": doc["type"],
            "title": doc["title"],
            "description": doc["description"],
            "content": f"<p>Conteúdo do documento: {doc['title']}</p>",
            "status": doc["status"],
            "version": 1,
            "required_signatures": doc["required_signatures"],
            "completed_signatures": doc["completed_signatures"],
            "tags": ["NR-1", "2025", doc["type"]],
            "is_demo": True,
            "created_at": (now - timedelta(days=random.randint(5, 60))).isoformat(),
            "updated_at": now.isoformat()
        }
        
        # Salvar em ambas collections para compatibilidade
        await db.evidencias_nr1_documentos.update_one(
            {"id": doc_id},
            {"$set": evidence},
            upsert=True
        )
        
        # Também salvar em evidencias_documentos (para endpoint de dossiê)
        await db.evidencias_documentos.update_one(
            {"id": doc_id},
            {"$set": evidence},
            upsert=True
        )
    
    print(f"✅ {len(documentos)} documentos de evidência criados")


# ============ FUNÇÃO PRINCIPAL ============

async def popular_empresa_demo():
    """Popula todos os dados da empresa demo"""
    print("\n" + "="*60)
    print("🚀 INICIANDO POPULAÇÃO DA EMPRESA DEMO")
    print("="*60 + "\n")
    
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    
    try:
        # Criar estrutura básica
        await criar_empresa_demo(db)
        await criar_usuario_demo(db)
        setores_ids = await criar_setores(db)
        cargos_ids = await criar_cargos(db)
        
        # Criar pessoas
        colaboradores = await criar_colaboradores(db, setores_ids, cargos_ids)
        await criar_gestores(db, setores_ids)
        
        # Criar conteúdo
        await criar_campanhas(db)
        await criar_noticias(db)
        await criar_politicas(db)
        await criar_treinamentos(db)
        await criar_reunioes(db)
        await criar_evidencias(db)
        await criar_notificacoes_portal(db)
        await criar_certificados(db)
        
        # ============ DADOS NR-1 PARA RELATÓRIOS ============
        print("\n" + "-"*40)
        print("📊 CRIANDO DADOS NR-1 PARA RELATÓRIOS")
        print("-"*40)
        
        await criar_campanha_nr1_completa(db, setores_ids, colaboradores)
        await criar_high_risk_sectors(db, setores_ids)
        await criar_planos_acao(db, setores_ids)
        await criar_evidencias_documentos(db)
        
        print("\n" + "="*60)
        print("✅ EMPRESA DEMO POPULADA COM SUCESSO!")
        print("="*60)
        print(f"\n📧 Login: {DEMO_USER_EMAIL}")
        print(f"🔑 Senha: Demo123!")
        print(f"🏢 Empresa: {DEMO_COMPANY_NAME}")
        print("\n")
        print("📑 RELATÓRIOS DISPONÍVEIS:")
        print("  - Setores de Risco (/dashboard/empresa/relatorios/setores-de-risco)")
        print("  - Plano de Ação NR-1 (/dashboard/empresa/plano-de-acao-nr1)")
        print("  - Central de Evidências (/dashboard/empresa/central-evidencias)")
        print("\n")
        
    except Exception as e:
        print(f"\n❌ Erro: {e}")
        import traceback
        traceback.print_exc()
        raise
    finally:
        client.close()


if __name__ == "__main__":
    asyncio.run(popular_empresa_demo())

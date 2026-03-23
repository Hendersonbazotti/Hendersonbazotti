"""
Script de Seed - Demonstração Cooperativa LAR
Cria dados completos para apresentação da plataforma NR-1 SOCIAL
"""

import asyncio
import os
import uuid
import random
import bcrypt
from datetime import datetime, timedelta, timezone
from motor.motor_asyncio import AsyncIOMotorClient

# Configuração
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'contabilidade_nr1')

# Dados da Cooperativa LAR
LAR_DATA = {
    "razao_social": "LAR Cooperativa Agroindustrial",
    "nome_fantasia": "Cooperativa LAR",
    "cnpj": "77.855.952/0001-30",
    "endereco": "Av. Irmãos Pereira, 2080 - Centro",
    "cidade": "Medianeira",
    "estado": "PR",
    "cep": "85884-000",
    "telefone": "(45) 3240-8000",
    "email": "contato@lar.ind.br",
    "website": "www.lar.ind.br",
    "missao": "Promover o desenvolvimento econômico e social dos associados e comunidade, de forma sustentada, através da agregação de valores à produção agropecuária.",
    "visao": "Ser a melhor cooperativa agroindustrial do Brasil, sendo percebida pelos clientes através da excelência de seus produtos e serviços.",
    "valores": [
        "Respeito e valorização ao ser humano e ao meio ambiente",
        "Honestidade, confiança, ética, transparência e humildade",
        "Convivência harmoniosa com o meio ambiente",
        "Aprendizado e aperfeiçoamento contínuo",
        "Segurança e qualidade de vida",
        "Compromisso com resultados"
    ],
    "cores": {
        "primaria": "#DC2626",  # Vermelho coração
        "secundaria": "#166534",  # Verde agro
        "accent": "#FCD34D"  # Amarelo dourado
    },
    "fundacao": "1964-03-19",
    "funcionarios": 25000,
    "associados": 15000
}

# Setores da cooperativa (distribuição de risco dramática)
SETORES = [
    {"nome": "Administrativo", "risco_previsto": "medio", "funcionarios": 25},
    {"nome": "Recursos Humanos", "risco_previsto": "medio", "funcionarios": 15},
    {"nome": "Financeiro", "risco_previsto": "baixo", "funcionarios": 20},
    {"nome": "Tecnologia da Informação", "risco_previsto": "alto", "funcionarios": 18},
    {"nome": "Atendimento ao Cooperado", "risco_previsto": "alto", "funcionarios": 30},
    {"nome": "Logística e Transporte", "risco_previsto": "alto", "funcionarios": 25},
    {"nome": "Produção Industrial", "risco_previsto": "medio", "funcionarios": 35},
    {"nome": "Controle de Qualidade", "risco_previsto": "baixo", "funcionarios": 12},
    {"nome": "Comercial e Vendas", "risco_previsto": "alto", "funcionarios": 22},
    {"nome": "Marketing", "risco_previsto": "baixo", "funcionarios": 8},
]

# Nomes brasileiros para gerar colaboradores
NOMES_MASCULINOS = [
    "João", "Pedro", "Lucas", "Matheus", "Gabriel", "Rafael", "Bruno", "Carlos", 
    "André", "Felipe", "Ricardo", "Marcelo", "Eduardo", "Fernando", "Gustavo",
    "Roberto", "Thiago", "Leonardo", "Diego", "Rodrigo", "Henrique", "Vinícius",
    "Daniel", "Alexandre", "Antônio", "José", "Marcos", "Paulo", "Leandro", "Fábio"
]

NOMES_FEMININOS = [
    "Maria", "Ana", "Juliana", "Fernanda", "Patricia", "Camila", "Amanda", "Bruna",
    "Carolina", "Daniela", "Gabriela", "Larissa", "Letícia", "Mariana", "Natália",
    "Priscila", "Rafaela", "Renata", "Sabrina", "Tatiana", "Vanessa", "Adriana",
    "Beatriz", "Cristina", "Eduarda", "Fabiana", "Helena", "Isabela", "Jéssica", "Karen"
]

SOBRENOMES = [
    "Silva", "Santos", "Oliveira", "Souza", "Rodrigues", "Ferreira", "Almeida", "Pereira",
    "Lima", "Gomes", "Costa", "Ribeiro", "Martins", "Carvalho", "Alves", "Araujo",
    "Fernandes", "Vieira", "Barbosa", "Rocha", "Dias", "Nascimento", "Andrade", "Moreira",
    "Nunes", "Marques", "Machado", "Mendes", "Freitas", "Cardoso", "Ramos", "Gonçalves",
    "Schmidt", "Weber", "Muller", "Schneider", "Fischer", "Bauer", "Krause", "Wagner"
]

CARGOS = [
    "Analista", "Assistente", "Coordenador(a)", "Supervisor(a)", "Gerente", 
    "Técnico(a)", "Auxiliar", "Especialista", "Consultor(a)", "Operador(a)"
]

# Perguntas do questionário NR-1 Psicossocial
PERGUNTAS_NR1 = [
    {
        "id": "q1",
        "texto": "Com que frequência você se sente sobrecarregado(a) com a quantidade de trabalho?",
        "categoria": "carga_trabalho",
        "peso": 3
    },
    {
        "id": "q2", 
        "texto": "Você consegue manter um equilíbrio saudável entre vida pessoal e trabalho?",
        "categoria": "equilibrio_vida",
        "peso": 3
    },
    {
        "id": "q3",
        "texto": "Como você avalia o apoio que recebe de seus superiores?",
        "categoria": "suporte_lideranca",
        "peso": 2
    },
    {
        "id": "q4",
        "texto": "Você se sente reconhecido(a) pelo trabalho que realiza?",
        "categoria": "reconhecimento",
        "peso": 2
    },
    {
        "id": "q5",
        "texto": "Com que frequência você experimenta situações de estresse no trabalho?",
        "categoria": "estresse",
        "peso": 3
    },
    {
        "id": "q6",
        "texto": "Você tem autonomia para tomar decisões relacionadas ao seu trabalho?",
        "categoria": "autonomia",
        "peso": 2
    },
    {
        "id": "q7",
        "texto": "Como você avalia a comunicação dentro da sua equipe?",
        "categoria": "comunicacao",
        "peso": 2
    },
    {
        "id": "q8",
        "texto": "Você se sente seguro(a) para expressar suas opiniões no ambiente de trabalho?",
        "categoria": "seguranca_psicologica",
        "peso": 3
    },
    {
        "id": "q9",
        "texto": "Com que frequência você tem dificuldades para dormir devido a preocupações do trabalho?",
        "categoria": "sono",
        "peso": 3
    },
    {
        "id": "q10",
        "texto": "Você acredita que a cooperativa se preocupa com o bem-estar dos colaboradores?",
        "categoria": "cultura_organizacional",
        "peso": 2
    }
]

def gerar_senha_hash(senha):
    return bcrypt.hashpw(senha.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def gerar_nome_completo():
    if random.random() > 0.5:
        nome = random.choice(NOMES_MASCULINOS)
        genero = "M"
    else:
        nome = random.choice(NOMES_FEMININOS)
        genero = "F"
    sobrenome1 = random.choice(SOBRENOMES)
    sobrenome2 = random.choice(SOBRENOMES)
    return f"{nome} {sobrenome1} {sobrenome2}", genero

def gerar_email(nome, dominio="lar.ind.br"):
    partes = nome.lower().split()
    email = f"{partes[0]}.{partes[-1]}@{dominio}"
    return email.replace("ã", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u")

def gerar_telefone():
    ddd = random.choice(["45", "44", "46"])
    numero = f"9{random.randint(1000, 9999)}-{random.randint(1000, 9999)}"
    return f"({ddd}) {numero}"

def gerar_cpf():
    numeros = [random.randint(0, 9) for _ in range(9)]
    # Cálculo dos dígitos verificadores (simplificado)
    numeros.append(random.randint(0, 9))
    numeros.append(random.randint(0, 9))
    return f"{numeros[0]}{numeros[1]}{numeros[2]}.{numeros[3]}{numeros[4]}{numeros[5]}.{numeros[6]}{numeros[7]}{numeros[8]}-{numeros[9]}{numeros[10]}"

def gerar_resposta_por_risco(risco_setor):
    """Gera resposta baseada no nível de risco do setor"""
    if risco_setor == "alto":
        # Respostas mais negativas (1-2 predominante)
        return random.choices([1, 2, 3, 4, 5], weights=[35, 30, 20, 10, 5])[0]
    elif risco_setor == "medio":
        # Respostas equilibradas (3 predominante)
        return random.choices([1, 2, 3, 4, 5], weights=[10, 20, 40, 20, 10])[0]
    else:  # baixo
        # Respostas mais positivas (4-5 predominante)
        return random.choices([1, 2, 3, 4, 5], weights=[5, 10, 20, 30, 35])[0]

def calcular_nivel_risco(pontuacao_media):
    if pontuacao_media <= 2.5:
        return "alto"
    elif pontuacao_media <= 3.5:
        return "medio"
    else:
        return "baixo"

async def seed_demo_lar():
    """Função principal de seed"""
    print("=" * 60)
    print("🌾 SEED DEMONSTRAÇÃO - COOPERATIVA LAR")
    print("=" * 60)
    
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    
    now = datetime.now(timezone.utc)
    
    # ============================================================
    # 1. CRIAR/ATUALIZAR EMPRESA LAR
    # ============================================================
    print("\n📦 Criando empresa Cooperativa LAR...")
    
    empresa_id = "lar-cooperativa-demo"
    
    empresa = {
        "id": empresa_id,
        "tenant_id": empresa_id,
        "razao_social": LAR_DATA["razao_social"],
        "nome_fantasia": LAR_DATA["nome_fantasia"],
        "cnpj": LAR_DATA["cnpj"],
        "endereco": LAR_DATA["endereco"],
        "cidade": LAR_DATA["cidade"],
        "estado": LAR_DATA["estado"],
        "cep": LAR_DATA["cep"],
        "telefone": LAR_DATA["telefone"],
        "email": LAR_DATA["email"],
        "website": LAR_DATA["website"],
        "missao": LAR_DATA["missao"],
        "visao": LAR_DATA["visao"],
        "valores": LAR_DATA["valores"],
        "cores_marca": LAR_DATA["cores"],
        "logo_url": "/static/logos/lar-logo.png",
        "status": "ativa",
        "plano": "enterprise",
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    
    await db.empresas.update_one(
        {"id": empresa_id},
        {"$set": empresa},
        upsert=True
    )
    print(f"   ✓ Empresa criada: {LAR_DATA['nome_fantasia']}")
    
    # ============================================================
    # 2. CRIAR USUÁRIO ADMIN DA LAR
    # ============================================================
    print("\n👤 Criando usuário admin...")
    
    senha_hash = gerar_senha_hash("Lar@2026")
    
    admin_lar = {
        "id": str(uuid.uuid4()),
        "email": "admin@lar.ind.br",
        "name": "Administrador LAR",
        "role": "empresa",
        "empresa_id": empresa_id,
        "tenant_id": empresa_id,
        "empresa_name": LAR_DATA["nome_fantasia"],
        "password_hash": senha_hash,
        "password": senha_hash,
        "is_active": True,
        "ativo": True,
        "created_at": now.isoformat()
    }
    
    await db.users.update_one(
        {"email": "admin@lar.ind.br"},
        {"$set": admin_lar},
        upsert=True
    )
    print(f"   ✓ Admin: admin@lar.ind.br / Lar@2026")
    
    # ============================================================
    # 3. CRIAR SETORES
    # ============================================================
    print("\n🏢 Criando setores...")
    
    setores_criados = []
    
    for setor_data in SETORES:
        setor_id = str(uuid.uuid4())
        setor = {
            "id": setor_id,
            "empresa_id": empresa_id,
            "tenant_id": empresa_id,
            "nome": setor_data["nome"],
            "descricao": f"Setor de {setor_data['nome']} da Cooperativa LAR",
            "responsavel": None,  # Será preenchido depois
            "risco_previsto": setor_data["risco_previsto"],
            "total_funcionarios": setor_data["funcionarios"],
            "status": "ativo",
            "created_at": now.isoformat()
        }
        
        await db.setores.update_one(
            {"empresa_id": empresa_id, "nome": setor_data["nome"]},
            {"$set": setor},
            upsert=True
        )
        
        setores_criados.append({
            **setor,
            "funcionarios_target": setor_data["funcionarios"]
        })
        print(f"   ✓ Setor: {setor_data['nome']} (Risco previsto: {setor_data['risco_previsto']})")
    
    # ============================================================
    # 4. CRIAR 200 COLABORADORES
    # ============================================================
    print("\n👥 Criando 200 colaboradores...")
    
    colaboradores_criados = []
    colaborador_count = 0
    
    for setor in setores_criados:
        num_colab = setor["funcionarios_target"]
        
        for i in range(num_colab):
            nome_completo, genero = gerar_nome_completo()
            email = gerar_email(nome_completo)
            
            # Garantir email único
            email_base = email.split("@")[0]
            email = f"{email_base}{colaborador_count}@lar.ind.br"
            
            cargo = random.choice(CARGOS)
            if genero == "F" and "(a)" in cargo:
                cargo = cargo.replace("(a)", "a")
            else:
                cargo = cargo.replace("(a)", "")
            
            colaborador_id = str(uuid.uuid4())
            colaborador = {
                "id": colaborador_id,
                "empresa_id": empresa_id,
                "tenant_id": empresa_id,
                "setor_id": setor["id"],
                "setor_nome": setor["nome"],
                "nome": nome_completo,
                "email": email,
                "telefone": gerar_telefone(),
                "cpf": gerar_cpf(),
                "cargo": f"{cargo} de {setor['nome']}",
                "data_admissao": (now - timedelta(days=random.randint(30, 3650))).strftime("%Y-%m-%d"),
                "genero": genero,
                "status": "ativo",
                "portal_ativo": True,
                "created_at": now.isoformat()
            }
            
            await db.colaboradores.insert_one(colaborador)
            colaboradores_criados.append({
                **colaborador,
                "setor_risco": setor["risco_previsto"]
            })
            colaborador_count += 1
    
    print(f"   ✓ {colaborador_count} colaboradores criados")
    
    # Definir responsáveis dos setores (primeiro colaborador de cada)
    for setor in setores_criados:
        responsavel = next((c for c in colaboradores_criados if c["setor_id"] == setor["id"]), None)
        if responsavel:
            await db.setores.update_one(
                {"id": setor["id"]},
                {"$set": {
                    "responsavel_id": responsavel["id"],
                    "responsavel_nome": responsavel["nome"],
                    "responsavel_email": responsavel["email"]
                }}
            )
    
    # ============================================================
    # 5. CRIAR CAMPANHA "Avaliação Psicossocial NR-1 - Março 2026"
    # ============================================================
    print("\n📋 Criando campanha NR-1...")
    
    campanha_id = str(uuid.uuid4())
    data_inicio = datetime(2026, 3, 1, tzinfo=timezone.utc)
    data_fim = datetime(2026, 3, 15, tzinfo=timezone.utc)
    
    campanha = {
        "id": campanha_id,
        "empresa_id": empresa_id,
        "tenant_id": empresa_id,
        "titulo": "Avaliação Psicossocial NR-1 - Março 2026",
        "descricao": "Avaliação completa dos riscos psicossociais conforme NR-1, abrangendo todos os setores da Cooperativa LAR.",
        "tipo": "nr1_psicossocial",
        "status": "concluida",
        "data_inicio": data_inicio.isoformat(),
        "data_fim": data_fim.isoformat(),
        "perguntas": PERGUNTAS_NR1,
        "total_colaboradores": colaborador_count,
        "total_respostas": 0,  # Será atualizado
        "taxa_participacao": 0,
        "created_at": data_inicio.isoformat(),
        "updated_at": now.isoformat()
    }
    
    await db.nr1_campanhas.update_one(
        {"id": campanha_id},
        {"$set": campanha},
        upsert=True
    )
    print(f"   ✓ Campanha criada: {campanha['titulo']}")
    
    # ============================================================
    # 6. CRIAR RESPOSTAS DOS COLABORADORES
    # ============================================================
    print("\n📝 Gerando respostas dos colaboradores...")
    
    respostas_por_setor = {}
    total_respostas = 0
    
    for colaborador in colaboradores_criados:
        # 95% de taxa de participação
        if random.random() > 0.95:
            continue
        
        resposta_id = str(uuid.uuid4())
        respostas_perguntas = []
        pontuacao_total = 0
        
        for pergunta in PERGUNTAS_NR1:
            valor = gerar_resposta_por_risco(colaborador["setor_risco"])
            respostas_perguntas.append({
                "pergunta_id": pergunta["id"],
                "pergunta_texto": pergunta["texto"],
                "categoria": pergunta["categoria"],
                "valor": valor,
                "peso": pergunta["peso"]
            })
            pontuacao_total += valor * pergunta["peso"]
        
        peso_total = sum(p["peso"] for p in PERGUNTAS_NR1)
        pontuacao_media = pontuacao_total / peso_total
        nivel_risco = calcular_nivel_risco(pontuacao_media)
        
        # Data de resposta aleatória durante o período da campanha
        dias_offset = random.randint(0, 14)
        data_resposta = data_inicio + timedelta(days=dias_offset, hours=random.randint(8, 18))
        
        resposta = {
            "id": resposta_id,
            "campanha_id": campanha_id,
            "empresa_id": empresa_id,
            "colaborador_id": colaborador["id"],
            "setor_id": colaborador["setor_id"],
            "setor_nome": colaborador["setor_nome"],
            "respostas": respostas_perguntas,
            "pontuacao_total": round(pontuacao_total, 2),
            "pontuacao_media": round(pontuacao_media, 2),
            "nivel_risco": nivel_risco,
            "anonimo": True,
            "respondido_em": data_resposta.isoformat(),
            "created_at": data_resposta.isoformat()
        }
        
        await db.campaign_responses.insert_one(resposta)
        total_respostas += 1
        
        # Acumular por setor
        setor_id = colaborador["setor_id"]
        if setor_id not in respostas_por_setor:
            respostas_por_setor[setor_id] = {
                "nome": colaborador["setor_nome"],
                "respostas": [],
                "pontuacoes": [],
                "riscos": {"alto": 0, "medio": 0, "baixo": 0}
            }
        
        respostas_por_setor[setor_id]["respostas"].append(resposta)
        respostas_por_setor[setor_id]["pontuacoes"].append(pontuacao_media)
        respostas_por_setor[setor_id]["riscos"][nivel_risco] += 1
    
    print(f"   ✓ {total_respostas} respostas geradas")
    
    # Atualizar campanha com estatísticas
    taxa_participacao = round((total_respostas / colaborador_count) * 100, 1)
    await db.nr1_campanhas.update_one(
        {"id": campanha_id},
        {"$set": {
            "total_respostas": total_respostas,
            "taxa_participacao": taxa_participacao
        }}
    )
    
    # ============================================================
    # 7. CALCULAR E SALVAR RESULTADOS POR SETOR
    # ============================================================
    print("\n📊 Calculando resultados por setor...")
    
    resultados_setores = []
    
    for setor_id, dados in respostas_por_setor.items():
        media_setor = sum(dados["pontuacoes"]) / len(dados["pontuacoes"]) if dados["pontuacoes"] else 0
        nivel_risco_setor = calcular_nivel_risco(media_setor)
        
        # Calcular por categoria
        categorias = {}
        for resp in dados["respostas"]:
            for r in resp["respostas"]:
                cat = r["categoria"]
                if cat not in categorias:
                    categorias[cat] = []
                categorias[cat].append(r["valor"])
        
        medias_categorias = {cat: round(sum(vals)/len(vals), 2) for cat, vals in categorias.items()}
        
        resultado = {
            "id": str(uuid.uuid4()),
            "campanha_id": campanha_id,
            "empresa_id": empresa_id,
            "setor_id": setor_id,
            "setor_nome": dados["nome"],
            "total_respostas": len(dados["respostas"]),
            "pontuacao_media": round(media_setor, 2),
            "nivel_risco": nivel_risco_setor,
            "distribuicao_risco": dados["riscos"],
            "medias_categorias": medias_categorias,
            "created_at": now.isoformat()
        }
        
        await db.campaign_results_setor.insert_one(resultado)
        resultados_setores.append(resultado)
        
        risco_emoji = "🔴" if nivel_risco_setor == "alto" else "🟡" if nivel_risco_setor == "medio" else "🟢"
        print(f"   {risco_emoji} {dados['nome']}: {nivel_risco_setor.upper()} (média: {media_setor:.2f})")
    
    # ============================================================
    # 8. CRIAR PLANOS DE AÇÃO POR SETOR
    # ============================================================
    print("\n📋 Criando planos de ação...")
    
    acoes_por_risco = {
        "alto": [
            {
                "acao": "Realizar sessão de escuta com psicólogo organizacional para todo o setor",
                "prazo_dias": 15,
                "prioridade": "alta",
                "beneficio": "Identificação imediata de casos críticos e encaminhamento para suporte especializado"
            },
            {
                "acao": "Implementar reuniões semanais de alinhamento para reduzir sobrecarga",
                "prazo_dias": 7,
                "prioridade": "alta",
                "beneficio": "Melhor distribuição de tarefas e redução do estresse por falta de clareza"
            },
            {
                "acao": "Treinar lideranças em gestão humanizada e comunicação não-violenta",
                "prazo_dias": 30,
                "prioridade": "alta",
                "beneficio": "Ambiente mais seguro psicologicamente e redução de conflitos"
            },
            {
                "acao": "Revisar distribuição de carga de trabalho e metas do setor",
                "prazo_dias": 20,
                "prioridade": "media",
                "beneficio": "Metas realistas aumentam engajamento e reduzem burnout"
            }
        ],
        "medio": [
            {
                "acao": "Promover rodas de conversa mensais sobre bem-estar",
                "prazo_dias": 30,
                "prioridade": "media",
                "beneficio": "Fortalecimento dos vínculos e identificação precoce de problemas"
            },
            {
                "acao": "Criar canal de feedback anônimo permanente",
                "prazo_dias": 15,
                "prioridade": "media",
                "beneficio": "Colaboradores se sentem ouvidos sem medo de retaliação"
            },
            {
                "acao": "Implementar pausas programadas durante a jornada",
                "prazo_dias": 7,
                "prioridade": "baixa",
                "beneficio": "Recuperação mental e física, aumentando produtividade"
            }
        ],
        "baixo": [
            {
                "acao": "Manter práticas atuais e monitorar indicadores trimestralmente",
                "prazo_dias": 90,
                "prioridade": "baixa",
                "beneficio": "Sustentabilidade das boas práticas já existentes"
            },
            {
                "acao": "Reconhecer publicamente boas práticas do setor",
                "prazo_dias": 15,
                "prioridade": "baixa",
                "beneficio": "Reforço positivo e motivação para manutenção do clima"
            }
        ]
    }
    
    for resultado in resultados_setores:
        plano_id = str(uuid.uuid4())
        acoes = acoes_por_risco.get(resultado["nivel_risco"], [])
        
        acoes_detalhadas = []
        for i, acao in enumerate(acoes):
            acao_id = str(uuid.uuid4())
            prazo = now + timedelta(days=acao["prazo_dias"])
            
            acoes_detalhadas.append({
                "id": acao_id,
                "ordem": i + 1,
                "descricao": acao["acao"],
                "beneficio": acao["beneficio"],
                "prazo": prazo.strftime("%Y-%m-%d"),
                "prioridade": acao["prioridade"],
                "status": "pendente",
                "responsavel_id": None,
                "evidencias": []
            })
        
        plano = {
            "id": plano_id,
            "campanha_id": campanha_id,
            "empresa_id": empresa_id,
            "setor_id": resultado["setor_id"],
            "setor_nome": resultado["setor_nome"],
            "nivel_risco": resultado["nivel_risco"],
            "pontuacao_media": resultado["pontuacao_media"],
            "acoes": acoes_detalhadas,
            "total_acoes": len(acoes_detalhadas),
            "acoes_concluidas": 0,
            "status": "em_andamento",
            "requer_assinatura": True,
            "assinado": False,
            "created_at": now.isoformat()
        }
        
        await db.planos_acao.insert_one(plano)
        print(f"   ✓ Plano de ação: {resultado['setor_nome']} ({len(acoes_detalhadas)} ações)")
    
    # ============================================================
    # 9. CRIAR EVENTOS DE LOG/TIMELINE
    # ============================================================
    print("\n📅 Criando timeline de eventos...")
    
    eventos = [
        {
            "tipo": "campanha_criada",
            "titulo": "Campanha NR-1 criada",
            "descricao": "Avaliação Psicossocial NR-1 - Março 2026 foi configurada e está pronta para início",
            "data": data_inicio - timedelta(days=2),
            "icone": "clipboard-list"
        },
        {
            "tipo": "campanha_iniciada",
            "titulo": "Campanha iniciada",
            "descricao": f"Questionários enviados para {colaborador_count} colaboradores via email e SMS",
            "data": data_inicio,
            "icone": "play"
        },
        {
            "tipo": "notificacoes_enviadas",
            "titulo": "Notificações disparadas",
            "descricao": f"{colaborador_count} emails e {colaborador_count} SMS enviados com link do Portal do Colaborador",
            "data": data_inicio + timedelta(hours=1),
            "icone": "mail"
        },
        {
            "tipo": "lembrete_enviado",
            "titulo": "Lembrete enviado",
            "descricao": "Lembrete automático enviado para colaboradores que ainda não responderam",
            "data": data_inicio + timedelta(days=7),
            "icone": "bell"
        },
        {
            "tipo": "campanha_encerrada",
            "titulo": "Campanha encerrada",
            "descricao": f"Período de respostas finalizado. {total_respostas} respostas coletadas ({taxa_participacao}% de participação)",
            "data": data_fim,
            "icone": "check-circle"
        },
        {
            "tipo": "relatorios_gerados",
            "titulo": "Relatórios gerados",
            "descricao": f"Análise de riscos concluída. {len([r for r in resultados_setores if r['nivel_risco'] == 'alto'])} setores identificados com risco alto",
            "data": data_fim + timedelta(days=1),
            "icone": "bar-chart"
        },
        {
            "tipo": "planos_criados",
            "titulo": "Planos de ação criados",
            "descricao": f"{len(resultados_setores)} planos de ação elaborados com base nos resultados",
            "data": data_fim + timedelta(days=2),
            "icone": "file-text"
        },
        {
            "tipo": "planos_enviados",
            "titulo": "Planos enviados para assinatura",
            "descricao": "Planos de ação enviados aos responsáveis de cada setor para assinatura digital",
            "data": data_fim + timedelta(days=3),
            "icone": "send"
        },
        {
            "tipo": "evidencias_arquivadas",
            "titulo": "Evidências arquivadas",
            "descricao": "Todos os documentos da campanha foram arquivados na Central de Evidências",
            "data": now,
            "icone": "archive"
        }
    ]
    
    for evento in eventos:
        evento_doc = {
            "id": str(uuid.uuid4()),
            "campanha_id": campanha_id,
            "empresa_id": empresa_id,
            "tipo": evento["tipo"],
            "titulo": evento["titulo"],
            "descricao": evento["descricao"],
            "icone": evento["icone"],
            "data": evento["data"].isoformat(),
            "created_at": evento["data"].isoformat()
        }
        await db.campanha_eventos.insert_one(evento_doc)
    
    print(f"   ✓ {len(eventos)} eventos criados na timeline")
    
    # ============================================================
    # 10. CRIAR COMUNICADOS NO PORTAL DO COLABORADOR
    # ============================================================
    print("\n📢 Criando comunicados para o Portal...")
    
    comunicados = [
        {
            "titulo": "Bem-vindos à Avaliação NR-1",
            "conteudo": """Prezado(a) Colaborador(a),

A Cooperativa LAR está realizando a Avaliação Psicossocial NR-1, uma importante iniciativa para cuidar do bem-estar de todos nós.

Sua participação é fundamental e completamente anônima. Reserve alguns minutos para responder ao questionário disponível aqui no Portal.

Juntos, construímos um ambiente de trabalho mais saudável!

Atenciosamente,
Recursos Humanos - LAR""",
            "tipo": "campanha",
            "prioridade": "alta"
        },
        {
            "titulo": "Semana da Saúde Mental - LAR Cuida de Você",
            "conteudo": """Nesta semana, celebramos a Saúde Mental no trabalho!

Programação:
- Segunda: Palestra sobre Equilíbrio Vida-Trabalho
- Quarta: Sessão de Mindfulness (12h30)
- Sexta: Roda de Conversa sobre Bem-Estar

Participe! Inscrições no RH.

#LARCuidaDeVocê""",
            "tipo": "evento",
            "prioridade": "media"
        },
        {
            "titulo": "61 Anos de História - Cooperativa LAR",
            "conteudo": """Em março, completamos 61 anos de história!

Desde 1964, construímos juntos uma trajetória de sucesso, sempre valorizando o ser humano e o desenvolvimento sustentável.

Obrigado por fazer parte desta família!

🌾 LAR - Promovendo o desenvolvimento econômico e social""",
            "tipo": "institucional",
            "prioridade": "baixa"
        }
    ]
    
    for i, com in enumerate(comunicados):
        comunicado_doc = {
            "id": str(uuid.uuid4()),
            "empresa_id": empresa_id,
            "titulo": com["titulo"],
            "conteudo": com["conteudo"],
            "tipo": com["tipo"],
            "prioridade": com["prioridade"],
            "ativo": True,
            "data_publicacao": (data_inicio - timedelta(days=3-i)).isoformat(),
            "created_at": now.isoformat()
        }
        await db.portal_comunicados.insert_one(comunicado_doc)
    
    print(f"   ✓ {len(comunicados)} comunicados criados")
    
    # ============================================================
    # RESUMO FINAL
    # ============================================================
    setores_alto = len([r for r in resultados_setores if r["nivel_risco"] == "alto"])
    setores_medio = len([r for r in resultados_setores if r["nivel_risco"] == "medio"])
    setores_baixo = len([r for r in resultados_setores if r["nivel_risco"] == "baixo"])
    
    print("\n" + "=" * 60)
    print("✅ SEED CONCLUÍDO COM SUCESSO!")
    print("=" * 60)
    print(f"""
📊 RESUMO DA DEMONSTRAÇÃO:

🏢 Empresa: {LAR_DATA['nome_fantasia']}
   - {len(SETORES)} setores criados
   - {colaborador_count} colaboradores

📋 Campanha: Avaliação Psicossocial NR-1 - Março 2026
   - {total_respostas} respostas ({taxa_participacao}% participação)
   - Período: 01/03 a 15/03/2026

📊 Resultados por Risco:
   🔴 Alto:  {setores_alto} setores
   🟡 Médio: {setores_medio} setores  
   🟢 Baixo: {setores_baixo} setores

🔐 CREDENCIAIS:
   Email: admin@lar.ind.br
   Senha: Lar@2026

🌐 Próximos passos:
   1. Acessar /login com as credenciais
   2. Navegar pelo dashboard da empresa
   3. Ver resultados da campanha
   4. Acessar Central de Evidências
""")

if __name__ == "__main__":
    asyncio.run(seed_demo_lar())

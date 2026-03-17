"""
Script para criar as Empresas Piloto com todos os dados necessários
Execute: python seed_empresas_piloto.py
"""

import os
import sys
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import bcrypt
import secrets
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

# Conectar ao MongoDB
client = MongoClient(os.environ.get("MONGO_URL"))
db = client[os.environ.get("DB_NAME", "nr1_social")]

# Senha padrão para todos os usuários piloto
SENHA_PADRAO = "Piloto@2026"
SENHA_HASH = bcrypt.hashpw(SENHA_PADRAO.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def gerar_codigo(prefixo):
    return f"{prefixo}-{secrets.token_hex(3).upper()}"

def criar_usuario(empresa_id, email, nome, cargo, role="user"):
    """Cria um usuário no banco"""
    user_id = str(ObjectId())  # Gerar ID único
    user = {
        "id": user_id,  # Campo id para autenticação
        "empresa_id": empresa_id,
        "email": email.lower(),
        "nome": nome,
        "name": nome,
        "cargo": cargo,
        "role": role,
        "password_hash": SENHA_HASH,
        "senha_texto": SENHA_PADRAO,  # Para exibição no resumo
        "ativo": True,
        "is_active": True,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    result = db.users.insert_one(user)
    print(f"  ✓ Usuário criado: {email} ({cargo})")
    return str(result.inserted_id)

def criar_colaborador(empresa_id, nome, email, setor, cargo):
    """Cria um colaborador no banco"""
    colaborador = {
        "empresa_id": empresa_id,
        "nome": nome,
        "email": email.lower(),
        "setor": setor,
        "cargo": cargo,
        "cpf": f"{secrets.randbelow(999):03d}.{secrets.randbelow(999):03d}.{secrets.randbelow(999):03d}-{secrets.randbelow(99):02d}",
        "telefone": f"(49) 9{secrets.randbelow(9999):04d}-{secrets.randbelow(9999):04d}",
        "data_nascimento": f"{1970 + secrets.randbelow(30)}-{secrets.randbelow(12)+1:02d}-{secrets.randbelow(28)+1:02d}",
        "data_admissao": f"202{secrets.randbelow(4)}-{secrets.randbelow(12)+1:02d}-{secrets.randbelow(28)+1:02d}",
        "status": "ativo",
        "senha_hash": SENHA_HASH,
        "senha_texto": SENHA_PADRAO,
        "created_at": datetime.now(timezone.utc)
    }
    result = db.colaboradores.insert_one(colaborador)
    return str(result.inserted_id)

def criar_campanha_completa(empresa_id, empresa_nome, total_colaboradores, status="concluida"):
    """Cria uma campanha com todos os dados de exemplo"""
    
    agora = datetime.now(timezone.utc)
    inicio = agora - timedelta(days=60)
    fim_respostas = agora - timedelta(days=30)
    
    campanha = {
        "empresa_id": empresa_id,
        "titulo": f"Campanha de Avaliação de Riscos Psicossociais - {empresa_nome}",
        "descricao": "Avaliação completa de riscos psicossociais conforme NR-1",
        "tipo": "nr1_psicossocial",
        "status": status,  # rascunho, ativa, em_andamento, concluida
        "data_inicio": inicio,
        "data_fim": fim_respostas if status == "concluida" else agora + timedelta(days=30),
        "total_colaboradores": total_colaboradores,
        "total_respostas": total_colaboradores if status == "concluida" else int(total_colaboradores * 0.6),
        "taxa_resposta": 100.0 if status == "concluida" else 60.0,
        "anonima": True,
        "created_at": inicio,
        "updated_at": agora
    }
    
    result = db.campanhas.insert_one(campanha)
    campanha_id = str(result.inserted_id)
    print(f"  ✓ Campanha criada: {campanha['titulo']} ({status})")
    
    # Criar resultados da campanha
    if status == "concluida":
        resultados = {
            "campanha_id": campanha_id,
            "empresa_id": empresa_id,
            "total_respostas": total_colaboradores,
            "taxa_resposta": 100.0,
            "data_processamento": agora,
            "riscos_identificados": [
                {"categoria": "Carga de Trabalho", "nivel": "moderado", "score": 65},
                {"categoria": "Relacionamento Interpessoal", "nivel": "baixo", "score": 25},
                {"categoria": "Autonomia", "nivel": "baixo", "score": 30},
                {"categoria": "Suporte Organizacional", "nivel": "moderado", "score": 55},
            ],
            "recomendacoes": [
                "Revisar distribuição de tarefas entre setores",
                "Implementar programa de pausas regulares",
                "Fortalecer canais de comunicação interna"
            ],
            "plano_acao_gerado": True,
            "created_at": agora
        }
        db.resultados_campanhas.insert_one(resultados)
        
        # Criar evidências
        evidencia = {
            "empresa_id": empresa_id,
            "campanha_id": campanha_id,
            "tipo": "relatorio_campanha",
            "titulo": f"Relatório Final - Campanha NR-1 - {empresa_nome}",
            "descricao": "Relatório completo com análise de riscos psicossociais",
            "arquivo_url": f"/evidencias/{campanha_id}/relatorio_final.pdf",
            "hash_integridade": secrets.token_hex(32),
            "data_geracao": agora,
            "valido_ate": agora + timedelta(days=365),
            "created_at": agora
        }
        db.evidencias.insert_one(evidencia)
        print(f"  ✓ Evidências e relatórios criados")
    
    return campanha_id

def criar_empresa_parceira(nome_fantasia, razao_social, cnpj, segmento, email, responsavel):
    """Cria uma empresa parceira"""
    
    codigo = gerar_codigo("PARC")
    
    parceira = {
        "nome_fantasia": nome_fantasia,
        "razao_social": razao_social,
        "cnpj": cnpj,
        "segmento": segmento,
        "email": email.lower(),
        "telefone": "(49) 3322-1100",
        "endereco": {
            "logradouro": "Rua Principal",
            "numero": "1000",
            "cidade": "Chapecó",
            "estado": "SC",
            "cep": "89801-000"
        },
        "responsavel_nome": responsavel,
        "responsavel_cargo": "Sócio Administrador",
        "codigo": codigo,
        "status": "aprovado",
        "ativo": True,
        "comissao_percentual": 25,
        "password_hash": SENHA_HASH,
        "senha_texto": SENHA_PADRAO,
        "aprovado_em": datetime.now(timezone.utc),
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    result = db.empresas_parceiras.insert_one(parceira)
    print(f"\n✓ EMPRESA PARCEIRA: {nome_fantasia}")
    print(f"  Email: {email}")
    print(f"  Senha: {SENHA_PADRAO}")
    print(f"  Código: {codigo}")
    
    return str(result.inserted_id), codigo

def criar_representante(nome, email, telefone, cidade):
    """Cria um representante"""
    
    codigo = gerar_codigo("REP")
    
    representante = {
        "nome": nome,
        "email": email.lower(),
        "telefone": telefone,
        "cidade": cidade,
        "estado": "SC",
        "codigo": codigo,
        "status": "aprovado",
        "ativo": True,
        "comissao_percentual": 25,
        "password_hash": SENHA_HASH,
        "senha_texto": SENHA_PADRAO,
        "aprovado_em": datetime.now(timezone.utc),
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    result = db.representantes.insert_one(representante)
    print(f"\n✓ REPRESENTANTE: {nome}")
    print(f"  Email: {email}")
    print(f"  Senha: {SENHA_PADRAO}")
    print(f"  Código: {codigo}")
    
    return str(result.inserted_id), codigo

def criar_empresa_cliente(nome_fantasia, razao_social, cnpj, total_colaboradores, status, parceiro_codigo=None, representante_codigo=None):
    """Cria uma empresa cliente"""
    
    empresa = {
        "nome_fantasia": nome_fantasia,
        "razao_social": razao_social,
        "nome": nome_fantasia,
        "cnpj": cnpj,
        "telefone": "(49) 3333-4444",
        "endereco": {
            "logradouro": "Av. Brasil",
            "numero": str(secrets.randbelow(2000) + 100),
            "cidade": "Chapecó",
            "estado": "SC",
            "cep": "89801-001"
        },
        "status": status,
        "ativo": status in ["ativo", "ativa"],
        "plano": "enterprise",
        "parceiro_codigo": parceiro_codigo,
        "representante_codigo": representante_codigo,
        "total_colaboradores": total_colaboradores,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    result = db.empresas.insert_one(empresa)
    empresa_id = str(result.inserted_id)
    
    indicado_por = ""
    if parceiro_codigo:
        indicado_por = f" (indicada por parceiro {parceiro_codigo})"
    elif representante_codigo:
        indicado_por = f" (indicada por representante {representante_codigo})"
    
    print(f"\n✓ EMPRESA CLIENTE: {nome_fantasia}{indicado_por}")
    print(f"  Status: {status}")
    print(f"  Colaboradores: {total_colaboradores}")
    
    return empresa_id

def criar_usuarios_empresa(empresa_id, empresa_nome_curto):
    """Cria os 6 usuários padrão para uma empresa"""
    
    usuarios = [
        (f"admin@{empresa_nome_curto}.piloto.com", "Administrador Geral", "Administrador Geral", "admin"),
        (f"comercial@{empresa_nome_curto}.piloto.com", "Gestor Comercial", "Gestor Setor Comercial", "gestor"),
        (f"producao@{empresa_nome_curto}.piloto.com", "Gestor Produção", "Gestor Setor Produção", "gestor"),
        (f"rh.a@{empresa_nome_curto}.piloto.com", "Maria RH", "RH (a)", "rh"),
        (f"ouvidor@{empresa_nome_curto}.piloto.com", "Ouvidor Empresa", "Ouvidor", "ouvidor"),
        (f"rh.b@{empresa_nome_curto}.piloto.com", "João RH", "RH (b)", "rh"),
    ]
    
    for email, nome, cargo, role in usuarios:
        criar_usuario(empresa_id, email, nome, cargo, role)

def criar_colaboradores_empresa(empresa_id, total):
    """Cria colaboradores para uma empresa"""
    
    setores = ["Comercial", "Produção", "Administrativo", "RH", "Financeiro", "TI", "Logística"]
    cargos = ["Analista", "Assistente", "Coordenador", "Supervisor", "Operador", "Técnico"]
    nomes = ["Ana", "Bruno", "Carlos", "Diana", "Eduardo", "Fernanda", "Gabriel", "Helena", 
             "Igor", "Julia", "Lucas", "Maria", "Nicolas", "Olivia", "Pedro", "Raquel",
             "Samuel", "Tatiana", "Ulisses", "Vanessa", "William", "Xavier", "Yasmin", "Zeca"]
    sobrenomes = ["Silva", "Santos", "Oliveira", "Souza", "Lima", "Costa", "Ferreira", "Rodrigues",
                  "Almeida", "Nascimento", "Araújo", "Martins", "Carvalho", "Gomes", "Ribeiro"]
    
    print(f"  Criando {total} colaboradores...")
    
    for i in range(total):
        nome = f"{nomes[i % len(nomes)]} {sobrenomes[i % len(sobrenomes)]}"
        email = f"colaborador{i+1}@empresa.piloto.com"
        setor = setores[i % len(setores)]
        cargo = cargos[i % len(cargos)]
        criar_colaborador(empresa_id, nome, email, setor, cargo)
    
    print(f"  ✓ {total} colaboradores criados")

def main():
    print("=" * 60)
    print("CRIAÇÃO DE EMPRESAS PILOTO - NR-1 SOCIAL")
    print("=" * 60)
    print(f"\nSenha padrão para todos os usuários: {SENHA_PADRAO}\n")
    
    # ==================== 1. CONTABILIDADE PILOTO (Empresa Parceira) ====================
    contabilidade_id, contabilidade_codigo = criar_empresa_parceira(
        nome_fantasia="Contabilidade Piloto",
        razao_social="Contabilidade Piloto Ltda",
        cnpj="11.111.111/0001-11",
        segmento="Contabilidade",
        email="contato@contabilidadepiloto.com.br",
        responsavel="Dr. João Contador"
    )
    
    # ==================== 2. COOPERATIVA LAR PILOTO (Ativada - 100 colaboradores) ====================
    cooperativa_id = criar_empresa_cliente(
        nome_fantasia="Cooperativa Lar Piloto",
        razao_social="Cooperativa Agroindustrial Lar Piloto",
        cnpj="22.222.222/0001-22",
        total_colaboradores=100,
        status="ativo",
        parceiro_codigo=contabilidade_codigo
    )
    
    # Criar usuários
    criar_usuarios_empresa(cooperativa_id, "cooperativa")
    
    # Criar colaboradores
    criar_colaboradores_empresa(cooperativa_id, 100)
    
    # Criar campanha completa
    criar_campanha_completa(cooperativa_id, "Cooperativa Lar Piloto", 100, "concluida")
    
    # ==================== 3. CONSTRUTORA PILOTO (Encerrada) ====================
    construtora_id = criar_empresa_cliente(
        nome_fantasia="Construtora Piloto",
        razao_social="Construtora Piloto Ltda",
        cnpj="33.333.333/0001-33",
        total_colaboradores=50,
        status="encerrado",
        parceiro_codigo=contabilidade_codigo
    )
    
    criar_usuarios_empresa(construtora_id, "construtora")
    
    # ==================== 4. REPRESENTANTE PARCEIRO PILOTO ====================
    representante_id, representante_codigo = criar_representante(
        nome="Carlos Representante Piloto",
        email="representante@piloto.com.br",
        telefone="(49) 99999-1234",
        cidade="Chapecó"
    )
    
    # ==================== 5. SUPERMERCADO PILOTO (Ativado - 80 colaboradores) ====================
    supermercado_id = criar_empresa_cliente(
        nome_fantasia="Supermercado Piloto",
        razao_social="Supermercado Piloto Ltda",
        cnpj="44.444.444/0001-44",
        total_colaboradores=80,
        status="ativo",
        representante_codigo=representante_codigo
    )
    
    # Criar usuários
    criar_usuarios_empresa(supermercado_id, "supermercado")
    
    # Criar colaboradores
    criar_colaboradores_empresa(supermercado_id, 80)
    
    # Criar campanha em trânsito
    criar_campanha_completa(supermercado_id, "Supermercado Piloto", 80, "em_andamento")
    
    # ==================== 6. INCORPORADORA PILOTO (Pendente) ====================
    incorporadora_id = criar_empresa_cliente(
        nome_fantasia="Incorporadora Piloto",
        razao_social="Incorporadora Piloto S.A.",
        cnpj="55.555.555/0001-55",
        total_colaboradores=120,
        status="pendente",
        representante_codigo=representante_codigo
    )
    
    criar_usuarios_empresa(incorporadora_id, "incorporadora")
    
    # ==================== RESUMO FINAL ====================
    print("\n" + "=" * 60)
    print("RESUMO DE CREDENCIAIS CRIADAS")
    print("=" * 60)
    print(f"\nSenha padrão para todos: {SENHA_PADRAO}")
    print("\n--- ADMIN GERAL ---")
    print("Email: admin@nr1.social")
    print("Senha: Admin@2026")
    
    print("\n--- EMPRESA PARCEIRA ---")
    print("Contabilidade Piloto")
    print("  Email: contato@contabilidadepiloto.com.br")
    print(f"  Senha: {SENHA_PADRAO}")
    print(f"  Código: {contabilidade_codigo}")
    print("  Empresas indicadas:")
    print("    - Cooperativa Lar Piloto (ATIVO)")
    print("    - Construtora Piloto (ENCERRADO)")
    
    print("\n--- REPRESENTANTE ---")
    print("Carlos Representante Piloto")
    print("  Email: representante@piloto.com.br")
    print(f"  Senha: {SENHA_PADRAO}")
    print(f"  Código: {representante_codigo}")
    print("  Empresas indicadas:")
    print("    - Supermercado Piloto (ATIVO)")
    print("    - Incorporadora Piloto (PENDENTE)")
    
    print("\n--- EMPRESAS CLIENTES ---")
    
    print("\n1. Cooperativa Lar Piloto (ATIVO - 100 colaboradores)")
    print("   Campanha: CONCLUÍDA com relatórios e evidências")
    print("   Usuários:")
    print(f"     admin@cooperativa.piloto.com / {SENHA_PADRAO}")
    print(f"     comercial@cooperativa.piloto.com / {SENHA_PADRAO}")
    print(f"     producao@cooperativa.piloto.com / {SENHA_PADRAO}")
    print(f"     rh.a@cooperativa.piloto.com / {SENHA_PADRAO}")
    print(f"     ouvidor@cooperativa.piloto.com / {SENHA_PADRAO}")
    print(f"     rh.b@cooperativa.piloto.com / {SENHA_PADRAO}")
    
    print("\n2. Supermercado Piloto (ATIVO - 80 colaboradores)")
    print("   Campanha: EM ANDAMENTO")
    print("   Usuários:")
    print(f"     admin@supermercado.piloto.com / {SENHA_PADRAO}")
    print(f"     comercial@supermercado.piloto.com / {SENHA_PADRAO}")
    print(f"     producao@supermercado.piloto.com / {SENHA_PADRAO}")
    print(f"     rh.a@supermercado.piloto.com / {SENHA_PADRAO}")
    print(f"     ouvidor@supermercado.piloto.com / {SENHA_PADRAO}")
    print(f"     rh.b@supermercado.piloto.com / {SENHA_PADRAO}")
    
    print("\n3. Construtora Piloto (ENCERRADO)")
    print("   Usuários:")
    print(f"     admin@construtora.piloto.com / {SENHA_PADRAO}")
    
    print("\n4. Incorporadora Piloto (PENDENTE)")
    print("   Usuários:")
    print(f"     admin@incorporadora.piloto.com / {SENHA_PADRAO}")
    
    print("\n" + "=" * 60)
    print("SEED COMPLETO!")
    print("=" * 60)

if __name__ == "__main__":
    main()

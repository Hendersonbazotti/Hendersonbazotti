"""
BLOCO 12 — ACEITES COM TRILHA DE CIÊNCIA
Rotas para gestão de aceites auditáveis no Portal do Colaborador.

Este módulo implementa:
- Registro de aceites com trilha de evidência completa
- Versionamento de termos
- Histórico auditável por colaborador
- Verificação de aceites obrigatórios pendentes
"""
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import uuid
import hashlib
import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/api/portal-colaborador/telemedicina/aceites", tags=["Portal Aceites"])

# MongoDB connection
client = MongoClient(os.environ.get("MONGO_URL"))
db = client[os.environ.get("DB_NAME", "nr1_social")]

# ============ TIPOS DE ACEITE ============

TIPOS_ACEITE = {
    "adesao_telemedicina": {
        "codigo": "adesao_telemedicina",
        "nome": "Adesão à Telemedicina",
        "descricao": "Aceite dos termos de adesão ao plano de telemedicina",
        "obrigatorio": True,
        "bloqueia_fluxo": True,
        "categoria": "telemedicina"
    },
    "termos_uso": {
        "codigo": "termos_uso",
        "nome": "Termos de Uso",
        "descricao": "Aceite dos termos de uso da plataforma",
        "obrigatorio": True,
        "bloqueia_fluxo": True,
        "categoria": "plataforma"
    },
    "politica_privacidade": {
        "codigo": "politica_privacidade",
        "nome": "Política de Privacidade",
        "descricao": "Aceite da política de privacidade e LGPD",
        "obrigatorio": True,
        "bloqueia_fluxo": True,
        "categoria": "plataforma"
    },
    "cobranca_telemedicina": {
        "codigo": "cobranca_telemedicina",
        "nome": "Aceite de Cobrança",
        "descricao": "Aceite dos termos de cobrança da telemedicina",
        "obrigatorio": True,
        "bloqueia_fluxo": True,
        "categoria": "financeiro"
    },
    "cobranca_familiares": {
        "codigo": "cobranca_familiares",
        "nome": "Aceite de Cobrança de Familiares",
        "descricao": "Aceite dos termos de cobrança para familiares incluídos",
        "obrigatorio": True,
        "bloqueia_fluxo": True,
        "categoria": "financeiro"
    },
    "convocacao": {
        "codigo": "convocacao",
        "nome": "Ciência de Convocação",
        "descricao": "Ciência de convocação ou comunicado obrigatório",
        "obrigatorio": True,
        "bloqueia_fluxo": False,
        "categoria": "comunicacao"
    },
    "campanha": {
        "codigo": "campanha",
        "nome": "Ciência de Campanha",
        "descricao": "Ciência de campanha ou documento interno obrigatório",
        "obrigatorio": False,
        "bloqueia_fluxo": False,
        "categoria": "comunicacao"
    },
    "treinamento": {
        "codigo": "treinamento",
        "nome": "Ciência de Treinamento",
        "descricao": "Ciência de participação em treinamento obrigatório",
        "obrigatorio": True,
        "bloqueia_fluxo": False,
        "categoria": "treinamento"
    },
    "documento_interno": {
        "codigo": "documento_interno",
        "nome": "Ciência de Documento Interno",
        "descricao": "Ciência de documento interno da empresa",
        "obrigatorio": False,
        "bloqueia_fluxo": False,
        "categoria": "documento"
    }
}

# ============ TERMOS VIGENTES (Versionados) ============

TERMOS_VIGENTES = {
    "adesao_telemedicina": {
        "versao": "1.0.0",
        "titulo": "Termos de Adesão à Telemedicina NR-1 SOCIAL",
        "data_vigencia": "2026-03-01",
        "texto": """
TERMO DE ADESÃO À TELEMEDICINA NR-1 SOCIAL

Ao aderir ao plano de telemedicina, o colaborador declara que:

1. AUTORIZAÇÃO
   - Autorizo o desconto mensal em folha de pagamento referente ao plano de telemedicina, quando aplicável.
   - Compreendo que a adesão está sujeita à aprovação do RH da empresa.

2. INFORMAÇÕES
   - Declaro que as informações fornecidas são verdadeiras e completas.
   - Comprometo-me a manter meus dados atualizados.

3. ATIVAÇÃO
   - Entendo que o benefício será ativado após a aprovação e integração com a plataforma médica.
   - As credenciais de acesso serão enviadas por e-mail.

4. PRIVACIDADE
   - Concordo com a política de privacidade e uso de dados pessoais para fins de atendimento médico.
   - Autorizo o compartilhamento de dados necessários com a plataforma de telemedicina.

5. CANCELAMENTO
   - Compreendo que posso cancelar a adesão respeitando o prazo mínimo de permanência de 12 meses.
   - Após o período mínimo, o cancelamento deve ser solicitado formalmente pelo portal ou RH.

6. RESPONSABILIDADES
   - A telemedicina não substitui atendimento presencial em casos de emergência.
   - É de minha responsabilidade utilizar o serviço de forma adequada.

Data de vigência: 01/03/2026
Versão: 1.0.0
"""
    },
    "termos_uso": {
        "versao": "1.0.0",
        "titulo": "Termos de Uso da Plataforma NR-1 SOCIAL",
        "data_vigencia": "2026-03-01",
        "texto": """
TERMOS DE USO DA PLATAFORMA NR-1 SOCIAL

1. ACEITAÇÃO DOS TERMOS
   Ao acessar e usar o Portal do Colaborador, você concorda com estes termos.

2. USO DA PLATAFORMA
   - O acesso é pessoal e intransferível.
   - É proibido compartilhar credenciais de acesso.
   - O uso deve ser exclusivamente para fins profissionais relacionados à empresa.

3. DADOS E CONTEÚDO
   - Você é responsável pela veracidade das informações fornecidas.
   - É proibido inserir conteúdo ofensivo, ilegal ou que viole direitos de terceiros.

4. SEGURANÇA
   - Mantenha suas credenciais em sigilo.
   - Comunique imediatamente qualquer uso não autorizado.

5. DISPONIBILIDADE
   - A plataforma pode ficar indisponível para manutenções programadas.
   - Não garantimos disponibilidade ininterrupta.

6. ALTERAÇÕES
   - Estes termos podem ser alterados a qualquer momento.
   - Alterações significativas serão comunicadas previamente.

Data de vigência: 01/03/2026
Versão: 1.0.0
"""
    },
    "politica_privacidade": {
        "versao": "1.0.0",
        "titulo": "Política de Privacidade - LGPD",
        "data_vigencia": "2026-03-01",
        "texto": """
POLÍTICA DE PRIVACIDADE - NR-1 SOCIAL (LGPD)

Em conformidade com a Lei Geral de Proteção de Dados (Lei 13.709/2018):

1. COLETA DE DADOS
   Coletamos dados pessoais necessários para:
   - Identificação (nome, CPF, e-mail, telefone)
   - Dados de saúde (para telemedicina)
   - Dados funcionais (empresa, setor, cargo)

2. FINALIDADE
   Os dados são utilizados para:
   - Prestação de serviços de telemedicina
   - Gestão de saúde ocupacional
   - Cumprimento de obrigações legais (NR-1)
   - Comunicação institucional

3. COMPARTILHAMENTO
   Seus dados podem ser compartilhados com:
   - Plataformas parceiras de telemedicina
   - Órgãos reguladores quando exigido por lei
   - Sua empresa empregadora (dados agregados)

4. DIREITOS DO TITULAR
   Você tem direito a:
   - Acessar seus dados
   - Corrigir dados incorretos
   - Solicitar exclusão (quando aplicável)
   - Revogar consentimentos

5. SEGURANÇA
   Adotamos medidas técnicas e administrativas para proteger seus dados.

6. RETENÇÃO
   Dados são mantidos pelo período necessário para cumprir as finalidades.

7. CONTATO
   Para exercer seus direitos: privacidade@nr1.social

Data de vigência: 01/03/2026
Versão: 1.0.0
"""
    },
    "cobranca_telemedicina": {
        "versao": "1.0.0",
        "titulo": "Termos de Cobrança da Telemedicina",
        "data_vigencia": "2026-03-01",
        "texto": """
TERMOS DE COBRANÇA DA TELEMEDICINA

1. VALORES
   - Valor mensal: R$ 39,70 (titular)
   - Forma de cobrança conforme política da empresa

2. CENÁRIOS DE COBRANÇA
   a) Empresa Custeia: Sem custo para o colaborador
   b) Desconto em Folha: Descontado mensalmente do salário
   c) Pagamento Portal: Pago diretamente pelo colaborador

3. VENCIMENTO
   - Data de vencimento: dia 10 de cada mês
   - Atraso sujeito a suspensão do serviço

4. CANCELAMENTO
   - Cancelamento pode ser solicitado a qualquer momento
   - Prazo de 30 dias para efetivação
   - Valores proporcionais não são devolvidos

5. ALTERAÇÕES
   - Valores podem ser reajustados anualmente
   - Alterações serão comunicadas com 30 dias de antecedência

Data de vigência: 01/03/2026
Versão: 1.0.0
"""
    },
    "cobranca_familiares": {
        "versao": "1.0.0",
        "titulo": "Termos de Cobrança de Familiares",
        "data_vigencia": "2026-03-01",
        "texto": """
TERMOS DE COBRANÇA DE FAMILIARES

1. VALORES
   - Valor por familiar: R$ 19,90/mês
   - Cobrança adicional ao plano do titular

2. FAMILIARES ELEGÍVEIS
   - Cônjuge/Companheiro(a)
   - Filhos(as)
   - Pais
   - Enteados(as)

3. FORMA DE COBRANÇA
   - Mesma forma de cobrança do titular
   - Desconto em folha ou pagamento no portal

4. INCLUSÃO E EXCLUSÃO
   - Inclusão: efeito imediato, cobrança proporcional
   - Exclusão: efeito no próximo ciclo de cobrança

5. RESPONSABILIDADE
   - O titular é responsável pelos familiares incluídos
   - Dados dos familiares devem ser verdadeiros

Data de vigência: 01/03/2026
Versão: 1.0.0
"""
    }
}


# ============ MODELOS PYDANTIC ============

class RegistrarAceiteRequest(BaseModel):
    colaborador_id: str
    empresa_id: Optional[str] = None
    tipo_aceite: str
    titulo_termo: Optional[str] = None
    versao_termo: Optional[str] = None
    texto_customizado: Optional[str] = None  # Para aceites de convocações/campanhas
    aceito: bool = True
    metadados: Optional[Dict[str, Any]] = None
    referencia_id: Optional[str] = None  # ID do documento/convocação/campanha relacionado


class VerificarObrigatoriosRequest(BaseModel):
    colaborador_id: str
    tipos_verificar: Optional[List[str]] = None  # Se None, verifica todos obrigatórios


# ============ FUNÇÕES AUXILIARES ============

def gerar_hash_documento(texto: str) -> str:
    """Gera hash SHA-256 do texto para garantir integridade."""
    return hashlib.sha256(texto.encode('utf-8')).hexdigest()


def obter_info_request(request: Request) -> Dict[str, str]:
    """Extrai informações do request para trilha de auditoria."""
    # Obter IP (considerando proxies)
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        ip = forwarded.split(",")[0].strip()
    else:
        ip = request.client.host if request.client else "unknown"
    
    user_agent = request.headers.get("user-agent", "unknown")
    origin = request.headers.get("origin", "unknown")
    
    return {
        "ip": ip,
        "user_agent": user_agent,
        "origin": origin
    }


def obter_termo_vigente(tipo_aceite: str) -> Optional[Dict]:
    """Retorna o termo vigente para um tipo de aceite."""
    return TERMOS_VIGENTES.get(tipo_aceite)


def obter_tipo_aceite_config(tipo: str) -> Optional[Dict]:
    """Retorna a configuração de um tipo de aceite."""
    return TIPOS_ACEITE.get(tipo)


# ============ ENDPOINTS ============

@router.post("/registrar")
async def registrar_aceite(request: Request, data: RegistrarAceiteRequest):
    """
    Registra um aceite com trilha de evidência completa.
    
    Cada aceite gera um novo registro (nunca sobrescreve).
    O texto é salvo como snapshot exato do momento do aceite.
    """
    colaborador_id = data.colaborador_id
    tipo_aceite = data.tipo_aceite
    
    # Validar tipo de aceite
    tipo_config = obter_tipo_aceite_config(tipo_aceite)
    if not tipo_config:
        raise HTTPException(status_code=400, detail=f"Tipo de aceite inválido: {tipo_aceite}")
    
    # Verificar se colaborador existe
    colaborador = db.portal_colaboradores.find_one(
        {"id": colaborador_id},
        {"_id": 0, "id": 1, "nome_completo": 1, "email": 1, "empresa_id": 1, "empresa": 1}
    )
    
    if not colaborador:
        raise HTTPException(status_code=404, detail="Colaborador não encontrado")
    
    # Obter termo vigente ou usar texto customizado
    termo_vigente = obter_termo_vigente(tipo_aceite)
    
    if data.texto_customizado:
        # Usar texto customizado (para convocações, campanhas, etc.)
        texto_snapshot = data.texto_customizado
        titulo_termo = data.titulo_termo or tipo_config["nome"]
        versao_termo = data.versao_termo or "custom"
    elif termo_vigente:
        # Usar termo vigente padrão
        texto_snapshot = termo_vigente["texto"]
        titulo_termo = termo_vigente["titulo"]
        versao_termo = termo_vigente["versao"]
    else:
        # Tipo de aceite sem termo padrão (convocação, campanha, etc.)
        texto_snapshot = f"Aceite/Ciência de: {tipo_config['nome']}"
        titulo_termo = data.titulo_termo or tipo_config["nome"]
        versao_termo = data.versao_termo or "1.0.0"
    
    # Gerar hash do documento para integridade
    hash_documento = gerar_hash_documento(texto_snapshot)
    
    # Obter informações do request
    info_request = obter_info_request(request)
    
    now = datetime.now(timezone.utc)
    
    # Criar registro do aceite
    aceite = {
        "id": str(uuid.uuid4()),
        "colaborador_id": colaborador_id,
        "colaborador_nome": colaborador.get("nome_completo"),
        "colaborador_email": colaborador.get("email"),
        "empresa_id": data.empresa_id or colaborador.get("empresa_id"),
        "empresa_nome": colaborador.get("empresa"),
        "tipo_aceite": tipo_aceite,
        "tipo_aceite_nome": tipo_config["nome"],
        "categoria": tipo_config["categoria"],
        "titulo_termo": titulo_termo,
        "versao_termo": versao_termo,
        "texto_snapshot": texto_snapshot,
        "aceito": data.aceito,
        "data_hora_aceite": now.isoformat(),
        "ip": info_request["ip"],
        "user_agent": info_request["user_agent"],
        "origem": "portal_colaborador",
        "hash_documento": hash_documento,
        "metadados": data.metadados or {},
        "referencia_id": data.referencia_id,
        "revogado": False,
        "data_revogacao": None,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    
    # Inserir na collection
    db.telemedicina_aceites.insert_one(aceite)
    
    # Remover _id antes de retornar
    aceite.pop("_id", None)
    
    return {
        "success": True,
        "message": f"Aceite de '{titulo_termo}' registrado com sucesso!",
        "aceite": {
            "id": aceite["id"],
            "tipo_aceite": tipo_aceite,
            "titulo_termo": titulo_termo,
            "versao_termo": versao_termo,
            "data_hora_aceite": aceite["data_hora_aceite"],
            "hash_documento": hash_documento
        }
    }


@router.get("/colaborador/{colaborador_id}")
async def listar_aceites_colaborador(
    colaborador_id: str,
    tipo_aceite: Optional[str] = None,
    categoria: Optional[str] = None,
    apenas_vigentes: bool = False
):
    """
    Lista todos os aceites de um colaborador.
    
    Pode filtrar por tipo, categoria ou apenas aceites vigentes (não revogados).
    """
    filtro = {"colaborador_id": colaborador_id}
    
    if tipo_aceite:
        filtro["tipo_aceite"] = tipo_aceite
    
    if categoria:
        filtro["categoria"] = categoria
    
    if apenas_vigentes:
        filtro["revogado"] = False
    
    aceites = list(db.telemedicina_aceites.find(
        filtro,
        {"_id": 0}
    ).sort("data_hora_aceite", -1))
    
    # Agrupar por tipo para resumo
    resumo_por_tipo = {}
    for aceite in aceites:
        tipo = aceite["tipo_aceite"]
        if tipo not in resumo_por_tipo:
            resumo_por_tipo[tipo] = {
                "tipo_aceite": tipo,
                "nome": aceite["tipo_aceite_nome"],
                "total": 0,
                "ultimo_aceite": None,
                "versao_atual": None
            }
        resumo_por_tipo[tipo]["total"] += 1
        if resumo_por_tipo[tipo]["ultimo_aceite"] is None:
            resumo_por_tipo[tipo]["ultimo_aceite"] = aceite["data_hora_aceite"]
            resumo_por_tipo[tipo]["versao_atual"] = aceite["versao_termo"]
    
    return {
        "colaborador_id": colaborador_id,
        "total": len(aceites),
        "aceites": aceites,
        "resumo_por_tipo": list(resumo_por_tipo.values()),
        "tipos_disponiveis": list(TIPOS_ACEITE.keys())
    }


@router.get("/detalhe/{aceite_id}")
async def obter_aceite_detalhe(aceite_id: str):
    """
    Retorna detalhes completos de um aceite específico.
    
    Inclui o texto snapshot completo para auditoria.
    """
    aceite = db.telemedicina_aceites.find_one(
        {"id": aceite_id},
        {"_id": 0}
    )
    
    if not aceite:
        raise HTTPException(status_code=404, detail="Aceite não encontrado")
    
    # Verificar integridade do documento
    hash_calculado = gerar_hash_documento(aceite.get("texto_snapshot", ""))
    integridade_ok = hash_calculado == aceite.get("hash_documento")
    
    return {
        "aceite": aceite,
        "verificacao_integridade": {
            "hash_armazenado": aceite.get("hash_documento"),
            "hash_calculado": hash_calculado,
            "integridade_ok": integridade_ok
        }
    }


@router.get("/ultimo/{colaborador_id}/{tipo_aceite}")
async def obter_ultimo_aceite(colaborador_id: str, tipo_aceite: str):
    """
    Retorna o último aceite de um tipo específico para um colaborador.
    
    Útil para verificar se o colaborador já aceitou a versão vigente.
    """
    # Validar tipo de aceite
    tipo_config = obter_tipo_aceite_config(tipo_aceite)
    if not tipo_config:
        raise HTTPException(status_code=400, detail=f"Tipo de aceite inválido: {tipo_aceite}")
    
    aceite = db.telemedicina_aceites.find_one(
        {
            "colaborador_id": colaborador_id,
            "tipo_aceite": tipo_aceite,
            "revogado": False
        },
        {"_id": 0},
        sort=[("data_hora_aceite", -1)]
    )
    
    # Verificar se a versão aceita é a vigente
    termo_vigente = obter_termo_vigente(tipo_aceite)
    versao_vigente = termo_vigente["versao"] if termo_vigente else None
    versao_aceita = aceite["versao_termo"] if aceite else None
    
    versao_atualizada = False
    if versao_vigente and versao_aceita:
        versao_atualizada = versao_aceita == versao_vigente
    
    return {
        "colaborador_id": colaborador_id,
        "tipo_aceite": tipo_aceite,
        "tipo_config": tipo_config,
        "tem_aceite": aceite is not None,
        "ultimo_aceite": aceite,
        "versao_vigente": versao_vigente,
        "versao_aceita": versao_aceita,
        "versao_atualizada": versao_atualizada,
        "precisa_novo_aceite": not versao_atualizada and tipo_config["obrigatorio"]
    }


@router.post("/verificar-obrigatorios")
async def verificar_aceites_obrigatorios(data: VerificarObrigatoriosRequest):
    """
    Verifica quais aceites obrigatórios estão pendentes para um colaborador.
    
    Retorna lista de aceites pendentes e se há bloqueio de fluxo.
    """
    colaborador_id = data.colaborador_id
    
    # Determinar quais tipos verificar
    if data.tipos_verificar:
        tipos_verificar = [t for t in data.tipos_verificar if t in TIPOS_ACEITE]
    else:
        # Verificar todos os obrigatórios
        tipos_verificar = [k for k, v in TIPOS_ACEITE.items() if v["obrigatorio"]]
    
    pendentes = []
    aceitos = []
    bloqueia_fluxo = False
    
    for tipo in tipos_verificar:
        tipo_config = TIPOS_ACEITE[tipo]
        termo_vigente = obter_termo_vigente(tipo)
        versao_vigente = termo_vigente["versao"] if termo_vigente else None
        
        # Buscar último aceite válido
        ultimo_aceite = db.telemedicina_aceites.find_one(
            {
                "colaborador_id": colaborador_id,
                "tipo_aceite": tipo,
                "revogado": False,
                "aceito": True
            },
            {"_id": 0, "id": 1, "versao_termo": 1, "data_hora_aceite": 1},
            sort=[("data_hora_aceite", -1)]
        )
        
        # Verificar se tem aceite da versão vigente
        tem_aceite_vigente = False
        if ultimo_aceite and versao_vigente:
            tem_aceite_vigente = ultimo_aceite.get("versao_termo") == versao_vigente
        elif ultimo_aceite and not versao_vigente:
            # Para tipos sem termo padrão, qualquer aceite vale
            tem_aceite_vigente = True
        
        if tem_aceite_vigente:
            aceitos.append({
                "tipo": tipo,
                "nome": tipo_config["nome"],
                "versao": ultimo_aceite.get("versao_termo"),
                "data_aceite": ultimo_aceite.get("data_hora_aceite")
            })
        else:
            pendentes.append({
                "tipo": tipo,
                "nome": tipo_config["nome"],
                "descricao": tipo_config["descricao"],
                "categoria": tipo_config["categoria"],
                "versao_vigente": versao_vigente,
                "bloqueia_fluxo": tipo_config["bloqueia_fluxo"]
            })
            
            if tipo_config["bloqueia_fluxo"]:
                bloqueia_fluxo = True
    
    return {
        "colaborador_id": colaborador_id,
        "aceitos": aceitos,
        "pendentes": pendentes,
        "total_aceitos": len(aceitos),
        "total_pendentes": len(pendentes),
        "todos_aceites_ok": len(pendentes) == 0,
        "bloqueia_fluxo": bloqueia_fluxo,
        "tipos_verificados": tipos_verificar
    }


@router.get("/termo-vigente/{tipo_aceite}")
async def obter_termo_vigente_endpoint(tipo_aceite: str):
    """
    Retorna o termo vigente para um tipo de aceite.
    
    Usado para exibir o texto completo antes do aceite.
    """
    tipo_config = obter_tipo_aceite_config(tipo_aceite)
    if not tipo_config:
        raise HTTPException(status_code=400, detail=f"Tipo de aceite inválido: {tipo_aceite}")
    
    termo = obter_termo_vigente(tipo_aceite)
    
    if not termo:
        return {
            "tipo_aceite": tipo_aceite,
            "tipo_config": tipo_config,
            "tem_termo_padrao": False,
            "termo": None,
            "mensagem": "Este tipo de aceite não possui termo padrão. O texto deve ser fornecido no momento do aceite."
        }
    
    return {
        "tipo_aceite": tipo_aceite,
        "tipo_config": tipo_config,
        "tem_termo_padrao": True,
        "termo": {
            "versao": termo["versao"],
            "titulo": termo["titulo"],
            "data_vigencia": termo["data_vigencia"],
            "texto": termo["texto"]
        }
    }


@router.get("/tipos")
async def listar_tipos_aceite(categoria: Optional[str] = None):
    """
    Lista todos os tipos de aceite disponíveis.
    
    Pode filtrar por categoria.
    """
    tipos = []
    categorias_encontradas = set()
    
    for codigo, config in TIPOS_ACEITE.items():
        if categoria and config["categoria"] != categoria:
            continue
        
        termo = obter_termo_vigente(codigo)
        tipos.append({
            "codigo": codigo,
            "nome": config["nome"],
            "descricao": config["descricao"],
            "obrigatorio": config["obrigatorio"],
            "bloqueia_fluxo": config["bloqueia_fluxo"],
            "categoria": config["categoria"],
            "tem_termo_padrao": termo is not None,
            "versao_vigente": termo["versao"] if termo else None
        })
        categorias_encontradas.add(config["categoria"])
    
    return {
        "tipos": tipos,
        "total": len(tipos),
        "categorias": list(categorias_encontradas)
    }


@router.post("/revogar/{aceite_id}")
async def revogar_aceite(aceite_id: str, motivo: Optional[str] = None):
    """
    Revoga um aceite anteriormente registrado.
    
    O aceite não é deletado, apenas marcado como revogado.
    """
    aceite = db.telemedicina_aceites.find_one(
        {"id": aceite_id},
        {"_id": 0}
    )
    
    if not aceite:
        raise HTTPException(status_code=404, detail="Aceite não encontrado")
    
    if aceite.get("revogado"):
        raise HTTPException(status_code=400, detail="Aceite já foi revogado anteriormente")
    
    now = datetime.now(timezone.utc)
    
    db.telemedicina_aceites.update_one(
        {"id": aceite_id},
        {
            "$set": {
                "revogado": True,
                "data_revogacao": now.isoformat(),
                "motivo_revogacao": motivo,
                "updated_at": now.isoformat()
            }
        }
    )
    
    return {
        "success": True,
        "message": "Aceite revogado com sucesso",
        "aceite_id": aceite_id,
        "data_revogacao": now.isoformat()
    }


@router.get("/estatisticas/{empresa_id}")
async def estatisticas_aceites_empresa(empresa_id: str):
    """
    Retorna estatísticas de aceites para uma empresa.
    
    Útil para dashboards administrativos.
    """
    pipeline = [
        {"$match": {"empresa_id": empresa_id, "revogado": False}},
        {
            "$group": {
                "_id": "$tipo_aceite",
                "total": {"$sum": 1},
                "colaboradores_unicos": {"$addToSet": "$colaborador_id"}
            }
        }
    ]
    
    resultados = list(db.telemedicina_aceites.aggregate(pipeline))
    
    estatisticas = []
    for r in resultados:
        tipo_config = TIPOS_ACEITE.get(r["_id"], {})
        estatisticas.append({
            "tipo_aceite": r["_id"],
            "nome": tipo_config.get("nome", r["_id"]),
            "total_aceites": r["total"],
            "colaboradores_unicos": len(r["colaboradores_unicos"])
        })
    
    # Total de colaboradores da empresa
    total_colaboradores = db.portal_colaboradores.count_documents({"empresa_id": empresa_id})
    
    return {
        "empresa_id": empresa_id,
        "estatisticas_por_tipo": estatisticas,
        "total_colaboradores": total_colaboradores,
        "total_aceites": sum(e["total_aceites"] for e in estatisticas)
    }

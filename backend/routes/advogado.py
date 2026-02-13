"""
Advogado Routes - Painel jurídico para advogados vinculados às empresas
"""
from fastapi import APIRouter, HTTPException
from typing import Optional, List
from pydantic import BaseModel

router = APIRouter(prefix="/api/advogado", tags=["advogado"])

# ==================== ENDPOINTS ====================

@router.get("/dashboard")
def get_advogado_dashboard():
    """Get dashboard data for advogado - returns demo data"""
    # For demo purposes, return mock data
    # In production, this would connect to the database
    
    return {
        "advogado": {
            "name": "Dr. João Silva",
            "email": "advogado@teste.com",
            "oab": "SC 12345"
        },
        "stats": {
            "empresas_vinculadas": 8,
            "documentos_total": 156,
            "compliance_ok": 5,
            "alertas": 2
        },
        "empresas": [
            {
                "id": "1",
                "name": "Indústria ABC Ltda",
                "cnpj": "12.345.678/0001-99",
                "status": "compliant",
                "risk_level": "low",
                "document_count": 12,
                "last_audit": "2026-02-10T00:00:00Z"
            },
            {
                "id": "2",
                "name": "Comércio XYZ S.A.",
                "cnpj": "98.765.432/0001-11",
                "status": "pending",
                "risk_level": "medium",
                "document_count": 8,
                "last_audit": "2026-01-05T00:00:00Z"
            },
            {
                "id": "3",
                "name": "Transportadora Norte",
                "cnpj": "55.666.777/0001-22",
                "status": "alert",
                "risk_level": "high",
                "document_count": 15,
                "last_audit": "2025-12-20T00:00:00Z"
            }
        ],
        "documentos_recentes": [],
        "alertas": []
    }


@router.get("/empresas/{empresa_id}/documentos")
def get_empresa_documentos(empresa_id: str):
    """Get all documents for a specific empresa - returns demo data"""
    
    # Demo data
    return {
        "empresa": {
            "id": empresa_id,
            "name": "Indústria ABC Ltda",
            "cnpj": "12.345.678/0001-99"
        },
        "documentos": [],
        "campanhas": [
            {
                "id": "1",
                "name": "Campanha Fevereiro 2026",
                "created_at": "2026-02-10T00:00:00Z",
                "status": "completed"
            },
            {
                "id": "2",
                "name": "Campanha Janeiro 2026",
                "created_at": "2026-01-15T00:00:00Z",
                "status": "completed"
            }
        ],
        "atas": [
            {
                "id": "1",
                "titulo": "Ata CIPA - Fevereiro 2026",
                "data": "2026-02-05T00:00:00Z"
            }
        ],
        "planos_acao": [
            {
                "id": "1",
                "titulo": "Plano de Ação - Setor Produção",
                "created_at": "2026-02-10T00:00:00Z"
            }
        ]
    }


@router.get("/jurisprudencia")
def get_jurisprudencia():
    """Get NR-1 related jurisprudence and legal references"""
    return {
        "sumulas": [
            {
                "id": "1",
                "titulo": "Súmulas TST sobre Assédio Moral",
                "descricao": "Compilado de súmulas do Tribunal Superior do Trabalho relacionadas a assédio moral no ambiente de trabalho",
                "tipo": "sumula"
            },
            {
                "id": "2",
                "titulo": "Súmula 443 TST - Dispensa Discriminatória",
                "descricao": "Presume-se discriminatória a despedida de empregado portador de doença grave",
                "tipo": "sumula"
            }
        ],
        "decisoes": [
            {
                "id": "1",
                "titulo": "TRT-12 - Riscos Psicossociais",
                "descricao": "Decisões recentes sobre responsabilidade do empregador em riscos psicossociais",
                "tipo": "decisao"
            },
            {
                "id": "2",
                "titulo": "TST - Indenização por Burnout",
                "descricao": "Jurisprudência sobre síndrome de burnout como doença ocupacional",
                "tipo": "decisao"
            }
        ],
        "pareceres": [
            {
                "id": "1",
                "titulo": "Parecer MTE sobre NR-1",
                "descricao": "Interpretação oficial do Ministério do Trabalho sobre implementação da NR-1",
                "tipo": "parecer"
            }
        ],
        "modelos": [
            {
                "id": "1",
                "titulo": "Modelo de Defesa - Processo Trabalhista",
                "descricao": "Template de contestação para ações envolvendo riscos psicossociais",
                "tipo": "modelo"
            },
            {
                "id": "2",
                "titulo": "Parecer Técnico NR-1",
                "descricao": "Modelo de parecer jurídico sobre conformidade NR-1",
                "tipo": "modelo"
            }
        ]
    }

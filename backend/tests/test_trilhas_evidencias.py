"""
Trilhas de Evidências NR-1 - Backend API Tests
Tests for automated evidence trail generation system

Endpoints tested:
- GET /api/trilhas-evidencias/templates - list available templates
- GET /api/trilhas-evidencias/templates/{template_id} - get template details
- POST /api/trilhas-evidencias/iniciar - create new trail for campaign
- GET /api/trilhas-evidencias/{company_id} - list company trails
- GET /api/trilhas-evidencias/{company_id}/{trilha_id} - trail details
- POST /api/trilhas-evidencias/{company_id}/{trilha_id}/avancar - advance step (blocked if signature pending)
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
EMPRESA_EMAIL = "hendersonbazotti+nr1@gmail.com"
EMPRESA_PASSWORD = "Palavra10-Palavra20-2026*Palavra30*Palavra40"
COMPANY_ID = "empresa-prod-teste"
EXISTING_TRILHA_ID = "242b6e42-0239-4898-afc2-79b433161a9a"


@pytest.fixture(scope="module")
def empresa_token():
    """Get authentication token for empresa user"""
    response = requests.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": EMPRESA_EMAIL, "password": EMPRESA_PASSWORD}
    )
    if response.status_code == 200:
        data = response.json()
        return data.get("access_token") or data.get("token")
    pytest.skip(f"Authentication failed: {response.status_code} - {response.text}")


@pytest.fixture(scope="module")
def headers(empresa_token):
    """Auth headers for requests"""
    return {"Authorization": f"Bearer {empresa_token}"}


class TestTrilhasEvidenciasTemplates:
    """Test template endpoints"""

    def test_listar_templates(self, headers):
        """Test GET /api/trilhas-evidencias/templates - list available templates"""
        response = requests.get(f"{BASE_URL}/api/trilhas-evidencias/templates", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "templates" in data
        templates = data["templates"]
        assert len(templates) >= 2, "Expected at least 2 templates (nr1_padrao, nr1_pulso)"
        
        # Verify template structure
        template_ids = [t["id"] for t in templates]
        assert "nr1_padrao" in template_ids
        assert "nr1_pulso" in template_ids
        
        for template in templates:
            assert "id" in template
            assert "nome" in template
            assert "descricao" in template
            assert "total_etapas" in template
            assert template["total_etapas"] > 0
        
        print(f"✓ Templates found: {[t['id'] for t in templates]}")

    def test_obter_template_nr1_padrao(self, headers):
        """Test GET /api/trilhas-evidencias/templates/nr1_padrao - get standard NR1 template details"""
        response = requests.get(f"{BASE_URL}/api/trilhas-evidencias/templates/nr1_padrao", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        template = response.json()
        assert template["id"] == "nr1_padrao"
        assert "nome" in template
        assert "descricao" in template
        assert "etapas" in template
        
        etapas = template["etapas"]
        assert len(etapas) == 8, f"NR1 Padrao should have 8 steps, got {len(etapas)}"
        
        # Verify step structure
        for etapa in etapas:
            assert "ordem" in etapa
            assert "id" in etapa
            assert "nome" in etapa
            assert "documento_tipo" in etapa
            assert "requer_assinatura" in etapa
            assert "gatilho" in etapa
        
        # Verify first step requires RH signature
        first_step = etapas[0]
        assert first_step["id"] == "abertura"
        assert first_step["requer_assinatura"] == True
        assert "rh" in first_step["assinaturas_obrigatorias"]
        
        print(f"✓ Template nr1_padrao has {len(etapas)} steps")
        print(f"  Steps: {[e['id'] for e in etapas]}")

    def test_obter_template_nr1_pulso(self, headers):
        """Test GET /api/trilhas-evidencias/templates/nr1_pulso - get pulse template details"""
        response = requests.get(f"{BASE_URL}/api/trilhas-evidencias/templates/nr1_pulso", headers=headers)
        
        assert response.status_code == 200
        
        template = response.json()
        assert template["id"] == "nr1_pulso"
        assert len(template["etapas"]) == 3, "NR1 Pulso should have 3 steps"
        
        print(f"✓ Template nr1_pulso has {len(template['etapas'])} steps")

    def test_obter_template_inexistente(self, headers):
        """Test GET /api/trilhas-evidencias/templates/invalid - should return 404"""
        response = requests.get(f"{BASE_URL}/api/trilhas-evidencias/templates/invalid_template", headers=headers)
        
        assert response.status_code == 404
        print("✓ Invalid template returns 404")


class TestTrilhasEvidenciasListagem:
    """Test trail listing endpoints"""

    def test_listar_trilhas_empresa(self, headers):
        """Test GET /api/trilhas-evidencias/{company_id} - list company trails"""
        response = requests.get(f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}", headers=headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "trilhas" in data
        assert "stats" in data
        
        stats = data["stats"]
        assert "total" in stats
        assert "ativas" in stats
        assert "concluidas" in stats
        
        print(f"✓ Company has {stats['total']} trails ({stats['ativas']} active, {stats['concluidas']} completed)")
        
        # Verify trail structure if there are trails
        if len(data["trilhas"]) > 0:
            trilha = data["trilhas"][0]
            assert "id" in trilha
            assert "company_id" in trilha
            assert "campaign_id" in trilha
            assert "tipo" in trilha
            assert "nome" in trilha
            assert "status" in trilha
            assert "etapas" in trilha
            assert "progresso_percentual" in trilha

    def test_obter_trilha_existente(self, headers):
        """Test GET /api/trilhas-evidencias/{company_id}/{trilha_id} - get trail details"""
        response = requests.get(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{EXISTING_TRILHA_ID}", 
            headers=headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "trilha" in data
        assert "documentos" in data
        assert "audit_logs" in data
        
        trilha = data["trilha"]
        assert trilha["id"] == EXISTING_TRILHA_ID
        assert trilha["company_id"] == COMPANY_ID
        assert "etapas" in trilha
        
        print(f"✓ Trail '{trilha['nome']}' found with {len(trilha['etapas'])} steps")
        print(f"  Status: {trilha['status']}, Progress: {trilha['progresso_percentual']}%")
        print(f"  Documents generated: {len(data['documentos'])}")

    def test_obter_trilha_inexistente(self, headers):
        """Test GET /api/trilhas-evidencias/{company_id}/{trilha_id} - should return 404 for invalid ID"""
        fake_id = str(uuid.uuid4())
        response = requests.get(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{fake_id}", 
            headers=headers
        )
        
        assert response.status_code == 404
        print("✓ Invalid trail returns 404")


class TestTrilhasEvidenciasAvanco:
    """Test trail advancement - should block when signature is pending"""

    def test_avancar_etapa_bloqueado_por_assinatura(self, headers):
        """Test POST /api/trilhas-evidencias/{company_id}/{trilha_id}/avancar - should return 400 if signature pending"""
        response = requests.post(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{EXISTING_TRILHA_ID}/avancar",
            headers=headers
        )
        
        # First step requires RH signature, so this should fail with 400
        assert response.status_code == 400, f"Expected 400 (signature pending), got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "detail" in data
        assert "assinatura" in data["detail"].lower() or "pendente" in data["detail"].lower()
        
        print(f"✓ Advance blocked correctly: {data['detail']}")


class TestTrilhasEvidenciasTimeline:
    """Test timeline endpoint"""

    def test_obter_timeline(self, headers):
        """Test GET /api/trilhas-evidencias/{company_id}/{trilha_id}/timeline"""
        response = requests.get(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{EXISTING_TRILHA_ID}/timeline",
            headers=headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "trilha_id" in data
        assert "nome" in data
        assert "status" in data
        assert "timeline" in data
        
        timeline = data["timeline"]
        assert len(timeline) > 0, "Timeline should have at least one entry"
        
        # Verify timeline entry structure
        for entry in timeline:
            assert "tipo" in entry
            assert "data" in entry
            assert "titulo" in entry
        
        print(f"✓ Timeline has {len(timeline)} entries")


class TestTrilhasEvidenciasCriacaoECancelamento:
    """Test trail creation and cancellation (creates test data that should be cleaned up)"""

    def test_criar_trilha_campanha_inexistente(self, headers):
        """Test POST /api/trilhas-evidencias/iniciar - should fail for non-existent campaign"""
        response = requests.post(
            f"{BASE_URL}/api/trilhas-evidencias/iniciar",
            json={
                "campaign_id": "fake-campaign-id-12345",
                "tipo": "nr1_padrao"
            },
            headers=headers
        )
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}: {response.text}"
        print("✓ Creating trail for non-existent campaign returns 404")

    def test_cancelar_trilha_inexistente(self, headers):
        """Test DELETE /api/trilhas-evidencias/{company_id}/{trilha_id} - should return 404"""
        fake_id = str(uuid.uuid4())
        response = requests.delete(
            f"{BASE_URL}/api/trilhas-evidencias/{COMPANY_ID}/{fake_id}",
            headers=headers
        )
        
        assert response.status_code == 404
        print("✓ Canceling non-existent trail returns 404")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

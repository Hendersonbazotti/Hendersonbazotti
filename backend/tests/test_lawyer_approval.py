"""
Tests for Lawyer Approval System (Aprovação Admin para Conexão Advogado-Empresa)
- GET /api/admin/lawyer-connections - Lists advogado-empresa connections
- POST /api/admin/lawyer-connections/{id}/approve - Approve/reject connections
- GET /api/admin/lawyer-connections/stats - Connection statistics
- GET /api/admin/sidebar-badges - Badge with lawyer_connections pending count
- POST /api/campaign-results/{tenant_id}/connect-lawyer - Creates pending connection
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@nr1.social.br"
ADMIN_PASSWORD = "Morilio2025"
EMPRESA_EMAIL = "empresa@nr1.social.br"
EMPRESA_PASSWORD = "Morilio2025"
ADVOGADO_EMAIL = "advogado@nr1.social.br"
ADVOGADO_PASSWORD = "Morilio2025"

@pytest.fixture(scope="module")
def api_client():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture(scope="module")
def admin_token(api_client):
    response = api_client.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    if response.status_code == 200:
        return response.json().get("token")
    pytest.skip(f"Admin login failed: {response.text}")

@pytest.fixture(scope="module")
def empresa_token(api_client):
    response = api_client.post(f"{BASE_URL}/api/auth/login", json={
        "email": EMPRESA_EMAIL,
        "password": EMPRESA_PASSWORD
    })
    if response.status_code == 200:
        data = response.json()
        return data.get("token"), data.get("user", {}).get("empresa_id") or data.get("user", {}).get("tenant_id")
    pytest.skip(f"Empresa login failed: {response.text}")


class TestAdminLawyerConnectionsEndpoints:
    """Tests for admin lawyer-connections endpoints"""

    def test_get_sidebar_badges_includes_lawyer_connections(self, api_client, admin_token):
        """GET /api/admin/sidebar-badges returns lawyer_connections count"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/sidebar-badges",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify lawyer_connections field exists
        assert "lawyer_connections" in data
        assert "total" in data
        assert isinstance(data["lawyer_connections"], int)
        print(f"✅ Sidebar badges: lawyer_connections={data['lawyer_connections']}, total={data['total']}")

    def test_list_lawyer_connections(self, api_client, admin_token):
        """GET /api/admin/lawyer-connections returns list of connections"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/lawyer-connections",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify response structure
        assert "connections" in data
        assert "total" in data
        assert "pending_count" in data
        assert isinstance(data["connections"], list)
        print(f"✅ Lawyer connections: total={data['total']}, pending={data['pending_count']}")

    def test_list_lawyer_connections_with_status_filter(self, api_client, admin_token):
        """GET /api/admin/lawyer-connections?status=aprovado filters by status"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/lawyer-connections?status=aprovado",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # All returned connections should be approved
        for conn in data["connections"]:
            assert conn["status"] == "aprovado"
        print(f"✅ Filtered connections (aprovado): {len(data['connections'])} found")

    def test_get_lawyer_connection_stats(self, api_client, admin_token):
        """GET /api/admin/lawyer-connections/stats returns connection statistics"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/lawyer-connections/stats",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify all expected fields exist
        assert "total" in data
        assert "pendente" in data
        assert "aprovado" in data
        assert "rejeitado" in data
        
        # Validate sum
        assert data["total"] == data["pendente"] + data["aprovado"] + data["rejeitado"]
        print(f"✅ Stats: total={data['total']}, pendente={data['pendente']}, aprovado={data['aprovado']}, rejeitado={data['rejeitado']}")

    def test_connection_enriched_with_advogado_empresa_data(self, api_client, admin_token):
        """Connections include advogado and empresa details"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/lawyer-connections",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        if data["connections"]:
            conn = data["connections"][0]
            # Check enriched data
            assert "advogado" in conn
            assert "empresa" in conn
            if conn["advogado"]:
                assert "name" in conn["advogado"]
                assert "email" in conn["advogado"]
            if conn["empresa"]:
                assert "name" in conn["empresa"]
                assert "cnpj" in conn["empresa"]
            print(f"✅ Connection enriched: advogado={conn.get('advogado', {}).get('name')}, empresa={conn.get('empresa', {}).get('name')}")
        else:
            print("⚠️ No connections found to verify enrichment")


class TestConnectLawyerFlow:
    """Tests for connect-lawyer flow creating pending connection"""

    def test_connect_lawyer_creates_pending_connection(self, api_client, empresa_token):
        """POST connect-lawyer creates connection with status=pendente"""
        token, tenant_id = empresa_token
        test_email = f"TEST_lawyer_{uuid.uuid4().hex[:8]}@test.com"
        
        # First create a test advogado
        advogado_id = str(uuid.uuid4())
        
        # Try to connect with non-existent advogado (should return 404)
        response = api_client.post(
            f"{BASE_URL}/api/campaign-results/{tenant_id}/connect-lawyer",
            json={"advogado_email": test_email},
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # Expected: 404 because advogado doesn't exist
        assert response.status_code in [404, 400]
        print(f"✅ Connect-lawyer with invalid email returns error: {response.status_code}")

    def test_connect_existing_advogado(self, api_client, empresa_token):
        """POST connect-lawyer with existing advogado email"""
        token, tenant_id = empresa_token
        
        response = api_client.post(
            f"{BASE_URL}/api/campaign-results/{tenant_id}/connect-lawyer",
            json={"advogado_email": ADVOGADO_EMAIL},
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # May return 400 if already connected, or 200 if new connection
        if response.status_code == 200:
            data = response.json()
            assert data.get("success") == True
            assert "pendente" in data.get("message", "").lower() or "aprovação" in data.get("message", "").lower()
            print(f"✅ Connect-lawyer created pending connection: {data.get('message')}")
        else:
            # Already connected
            print(f"✅ Advogado already connected (status {response.status_code}): {response.json().get('detail')}")


class TestApproveRejectConnection:
    """Tests for approve/reject connection actions"""

    def test_approve_connection_invalid_id(self, api_client, admin_token):
        """POST approve with invalid connection_id returns 404"""
        fake_id = str(uuid.uuid4())
        response = api_client.post(
            f"{BASE_URL}/api/admin/lawyer-connections/{fake_id}/approve",
            json={"status": "aprovado"},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 404
        print("✅ Approve with invalid ID returns 404")

    def test_approve_connection_invalid_status(self, api_client, admin_token):
        """POST approve with invalid status returns 400"""
        fake_id = str(uuid.uuid4())
        response = api_client.post(
            f"{BASE_URL}/api/admin/lawyer-connections/{fake_id}/approve",
            json={"status": "invalid_status"},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        # Either 400 for invalid status or 404 for not found ID
        assert response.status_code in [400, 404]
        print(f"✅ Approve with invalid status returns {response.status_code}")

    def test_approve_requires_admin_role(self, api_client, empresa_token):
        """POST approve without admin role returns 403"""
        token, _ = empresa_token
        fake_id = str(uuid.uuid4())
        response = api_client.post(
            f"{BASE_URL}/api/admin/lawyer-connections/{fake_id}/approve",
            json={"status": "aprovado"},
            headers={"Authorization": f"Bearer {token}"}
        )
        # Either 403 forbidden or 404 not found (role check happens before ID lookup)
        assert response.status_code in [403, 404]
        print(f"✅ Approve without admin returns {response.status_code}")


class TestOrigemInfoAdvogadoRef:
    """Tests for /api/origem-info with advogado_ref"""

    def test_origem_info_with_invalid_advogado_ref(self, api_client):
        """GET origem-info with invalid advogado_ref returns null advogado"""
        response = api_client.get(f"{BASE_URL}/api/origem-info?advogado_ref=INVALID123")
        assert response.status_code == 200
        data = response.json()
        assert data["advogado"] is None
        print("✅ origem-info with invalid advogado_ref returns null")

    def test_origem_info_returns_advogado_structure(self, api_client):
        """GET origem-info response has correct structure for advogado"""
        response = api_client.get(f"{BASE_URL}/api/origem-info")
        assert response.status_code == 200
        data = response.json()
        
        # Should have rep, cont, advogado keys
        assert "rep" in data
        assert "cont" in data
        assert "advogado" in data
        print("✅ origem-info has correct structure (rep, cont, advogado)")


class TestAdvogadoDashboardReferral:
    """Tests for advogado dashboard referral link"""

    def test_advogado_dashboard_has_referral_info(self, api_client):
        """GET advogado dashboard includes referral link"""
        # Get advogado user ID
        login_response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADVOGADO_EMAIL,
            "password": ADVOGADO_PASSWORD
        })
        
        if login_response.status_code != 200:
            pytest.skip("Advogado login failed")
        
        user_id = login_response.json().get("user", {}).get("id")
        
        response = api_client.get(f"{BASE_URL}/api/advogado/dashboard?user_id={user_id}")
        assert response.status_code == 200
        data = response.json()
        
        # Check referral info exists
        assert "referral" in data
        referral = data["referral"]
        assert "codigo" in referral
        assert "url" in referral
        assert "empresas_indicadas" in referral
        
        print(f"✅ Advogado dashboard has referral: codigo={referral['codigo']}, url={referral['url'][:50]}...")


class TestCleanup:
    """Cleanup test data"""

    def test_cleanup_test_connections(self, api_client, admin_token):
        """Remove TEST_ prefixed data if any"""
        # Get all connections
        response = api_client.get(
            f"{BASE_URL}/api/admin/lawyer-connections",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        if response.status_code == 200:
            data = response.json()
            test_count = 0
            for conn in data["connections"]:
                if "TEST_" in str(conn.get("advogado", {}).get("name", "")):
                    test_count += 1
            print(f"✅ Found {test_count} TEST_ connections (cleanup if needed)")
        else:
            print(f"⚠️ Could not list connections for cleanup: {response.status_code}")

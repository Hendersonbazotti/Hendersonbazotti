"""
Test BLOCO 11 - Familiares e Cobrança da Telemedicina
Testa os endpoints de gerenciamento de familiares/dependentes no plano de telemedicina.

Endpoints testados:
- GET /api/portal-colaborador/telemedicina/familiares/{colaborador_id} - Listar familiares
- POST /api/portal-colaborador/telemedicina/familiares/adicionar - Adicionar familiar
- DELETE /api/portal-colaborador/telemedicina/familiares/{familiar_id} - Remover familiar
- POST /api/portal-colaborador/telemedicina/familiares/registrar-aceite - Registrar aceite
- GET /api/portal-colaborador/telemedicina/familiares/cobranca/{colaborador_id} - Obter cobrança
"""

import pytest
import requests
import os
from datetime import datetime
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Credenciais de teste fornecidas
COLABORADOR_ID = "74b47f98-1d8b-4939-aa20-a0fe1dab2069"
COLABORADOR_EMAIL = "teste.colaborador@nr1.social"
COLABORADOR_SENHA = "Teste123!"

class TestListarFamiliares:
    """Tests for GET /api/portal-colaborador/telemedicina/familiares/{colaborador_id}"""
    
    def test_listar_familiares_sucesso(self):
        """Should return familiares list for valid colaborador_id"""
        response = requests.get(f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/{COLABORADOR_ID}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        # Verify response structure
        assert "familiares" in data, "Response should contain 'familiares'"
        assert "total" in data, "Response should contain 'total'"
        assert "cobranca" in data, "Response should contain 'cobranca'"
        assert "parentescos_permitidos" in data, "Response should contain 'parentescos_permitidos'"
        
        # Verify cobranca structure
        cobranca = data["cobranca"]
        assert "valor_por_familiar" in cobranca, "Cobranca should have valor_por_familiar"
        assert "valor_total" in cobranca, "Cobranca should have valor_total"
        assert cobranca["valor_por_familiar"] == 19.90, "Valor por familiar should be 19.90"
        
        # Verify parentescos_permitidos
        parentescos = data["parentescos_permitidos"]
        assert len(parentescos) > 0, "Should have allowed parentescos"
        assert "Cônjuge" in parentescos, "Cônjuge should be in allowed parentescos"
        assert "Filho(a)" in parentescos, "Filho(a) should be in allowed parentescos"
        
        print(f"SUCCESS: Listed {data['total']} familiares")
        print(f"Familiares: {[f.get('nome_completo') for f in data['familiares']]}")
        print(f"Cobranca: R$ {cobranca['valor_total']:.2f}/mês")

    def test_listar_familiares_colaborador_inexistente(self):
        """Should return empty list or 404 for non-existent colaborador"""
        fake_id = str(uuid.uuid4())
        response = requests.get(f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/{fake_id}")
        # API returns 200 with empty familiares list
        assert response.status_code in [200, 404], f"Expected 200 or 404, got {response.status_code}"
        
        if response.status_code == 200:
            data = response.json()
            assert data["total"] == 0, "Should have 0 familiares for non-existent colaborador"


class TestAdicionarFamiliar:
    """Tests for POST /api/portal-colaborador/telemedicina/familiares/adicionar"""
    
    def test_adicionar_familiar_sucesso(self):
        """Should successfully add a new familiar"""
        test_familiar = {
            "colaborador_id": COLABORADOR_ID,
            "nome_completo": f"TEST_Familiar_{uuid.uuid4().hex[:8]}",
            "cpf": None,  # Optional field
            "data_nascimento": "2000-01-15",
            "parentesco": "Filho(a)",
            "telefone": "(11) 99999-8888",
            "email": "test.familiar@test.com"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/adicionar",
            json=test_familiar
        )
        assert response.status_code in [200, 201], f"Expected 200/201, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["success"] == True, "Should return success=true"
        assert "familiar" in data, "Should return familiar object"
        assert data["familiar"]["nome_completo"] == test_familiar["nome_completo"]
        assert data["familiar"]["parentesco"] == test_familiar["parentesco"]
        assert data["valor_adicional"] == 19.90, "Valor adicional should be 19.90"
        
        # Store familiar_id for cleanup
        familiar_id = data["familiar"]["id"]
        print(f"SUCCESS: Added familiar with ID: {familiar_id}")
        
        # Cleanup - remove test familiar
        cleanup = requests.delete(f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/{familiar_id}")
        print(f"Cleanup: {cleanup.status_code}")
        
        return familiar_id

    def test_adicionar_familiar_campos_obrigatorios_faltando(self):
        """Should fail when required fields are missing"""
        # Missing nome_completo
        test_familiar = {
            "colaborador_id": COLABORADOR_ID,
            "data_nascimento": "2000-01-15",
            "parentesco": "Filho(a)"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/adicionar",
            json=test_familiar
        )
        # Should fail validation
        assert response.status_code in [400, 422], f"Expected 400/422, got {response.status_code}: {response.text}"

    def test_adicionar_familiar_parentesco_invalido(self):
        """Should fail when parentesco is not in allowed list"""
        test_familiar = {
            "colaborador_id": COLABORADOR_ID,
            "nome_completo": "Test Familiar Invalid",
            "data_nascimento": "2000-01-15",
            "parentesco": "Primo(a)"  # Not in allowed list
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/adicionar",
            json=test_familiar
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        assert "inválido" in response.json().get("detail", "").lower() or "parentesco" in response.json().get("detail", "").lower()

    def test_adicionar_familiar_cpf_duplicado(self):
        """Should prevent duplicate CPF for same colaborador"""
        test_cpf = "111.222.333-44"
        test_familiar = {
            "colaborador_id": COLABORADOR_ID,
            "nome_completo": f"TEST_DuplicateCPF_{uuid.uuid4().hex[:6]}",
            "cpf": test_cpf,
            "data_nascimento": "2000-01-15",
            "parentesco": "Filho(a)"
        }
        
        # First add
        response1 = requests.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/adicionar",
            json=test_familiar
        )
        
        if response1.status_code in [200, 201]:
            familiar_id = response1.json()["familiar"]["id"]
            
            # Second add with same CPF should fail
            test_familiar["nome_completo"] = f"TEST_DuplicateCPF2_{uuid.uuid4().hex[:6]}"
            response2 = requests.post(
                f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/adicionar",
                json=test_familiar
            )
            assert response2.status_code == 400, f"Should fail duplicate CPF: {response2.text}"
            
            # Cleanup
            requests.delete(f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/{familiar_id}")


class TestRemoverFamiliar:
    """Tests for DELETE /api/portal-colaborador/telemedicina/familiares/{familiar_id}"""
    
    def test_remover_familiar_sucesso(self):
        """Should successfully remove (soft delete) a familiar"""
        # First add a familiar to delete
        test_familiar = {
            "colaborador_id": COLABORADOR_ID,
            "nome_completo": f"TEST_ToDelete_{uuid.uuid4().hex[:8]}",
            "data_nascimento": "1995-06-20",
            "parentesco": "Cônjuge"
        }
        
        add_response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/adicionar",
            json=test_familiar
        )
        assert add_response.status_code in [200, 201], f"Setup failed: {add_response.text}"
        familiar_id = add_response.json()["familiar"]["id"]
        
        # Now delete
        delete_response = requests.delete(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/{familiar_id}"
        )
        assert delete_response.status_code == 200, f"Expected 200, got {delete_response.status_code}: {delete_response.text}"
        
        data = delete_response.json()
        assert data["success"] == True, "Should return success=true"
        assert "removido" in data["message"].lower(), "Message should mention removal"
        print(f"SUCCESS: Removed familiar {familiar_id}")
        
        # Verify not in list anymore
        list_response = requests.get(f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/{COLABORADOR_ID}")
        familiares = list_response.json()["familiares"]
        familiar_ids = [f["id"] for f in familiares]
        assert familiar_id not in familiar_ids, "Removed familiar should not appear in list"

    def test_remover_familiar_inexistente(self):
        """Should return 404 for non-existent familiar"""
        fake_id = str(uuid.uuid4())
        response = requests.delete(f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/{fake_id}")
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"


class TestRegistrarAceiteFamiliares:
    """Tests for POST /api/portal-colaborador/telemedicina/familiares/registrar-aceite"""
    
    def test_registrar_aceite_sucesso(self):
        """Should successfully register acceptance for familiares billing"""
        request_data = {
            "colaborador_id": COLABORADOR_ID,
            "aceite_termos": True,
            "aceite_valor": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/registrar-aceite",
            json=request_data
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["success"] == True, "Should return success=true"
        assert "num_familiares" in data, "Should return num_familiares"
        assert "valor_total" in data, "Should return valor_total"
        assert "data_aceite" in data, "Should return data_aceite"
        
        print(f"SUCCESS: Aceite registrado para {data['num_familiares']} familiares, valor: R$ {data['valor_total']:.2f}")

    def test_registrar_aceite_sem_termos(self):
        """Should fail when aceite_termos is false"""
        request_data = {
            "colaborador_id": COLABORADOR_ID,
            "aceite_termos": False,  # Not accepted
            "aceite_valor": True
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/registrar-aceite",
            json=request_data
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"

    def test_registrar_aceite_sem_valor(self):
        """Should fail when aceite_valor is false"""
        request_data = {
            "colaborador_id": COLABORADOR_ID,
            "aceite_termos": True,
            "aceite_valor": False  # Not accepted
        }
        
        response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/registrar-aceite",
            json=request_data
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"


class TestCobrancaFamiliares:
    """Tests for GET /api/portal-colaborador/telemedicina/familiares/cobranca/{colaborador_id}"""
    
    def test_obter_cobranca_familiares(self):
        """Should return detailed billing information for familiares"""
        response = requests.get(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/cobranca/{COLABORADOR_ID}"
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify response structure
        assert "familiares" in data, "Should contain familiares list"
        assert "num_familiares" in data, "Should contain num_familiares"
        assert "valor_por_familiar" in data, "Should contain valor_por_familiar"
        assert "valor_total" in data, "Should contain valor_total"
        assert "forma_cobranca" in data, "Should contain forma_cobranca"
        assert "resumo" in data, "Should contain resumo"
        
        # Verify values
        assert data["valor_por_familiar"] == 19.90, "Valor por familiar should be 19.90"
        
        # Verify resumo structure
        resumo = data["resumo"]
        assert "titular" in resumo, "Resumo should have titular info"
        assert "familiares" in resumo, "Resumo should have familiares info"
        assert "total_geral" in resumo, "Resumo should have total_geral"
        
        print(f"SUCCESS: Cobrança retrieved")
        print(f"Familiares: {data['num_familiares']}")
        print(f"Valor por familiar: R$ {data['valor_por_familiar']:.2f}")
        print(f"Valor total familiares: R$ {data['valor_total']:.2f}")
        print(f"Forma de cobrança: {data['forma_cobranca']}")
        print(f"Total geral (titular + familiares): R$ {resumo['total_geral']:.2f}")


class TestFluxoCompletoFamiliares:
    """Integration test: Complete flow of adding, listing, billing, and removing familiares"""
    
    def test_fluxo_completo(self):
        """Test complete CRUD flow for familiares"""
        
        # 1. Get initial state
        print("\n--- STEP 1: Get initial state ---")
        initial_response = requests.get(f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/{COLABORADOR_ID}")
        assert initial_response.status_code == 200
        initial_count = initial_response.json()["total"]
        print(f"Initial familiares count: {initial_count}")
        
        # 2. Add new familiar
        print("\n--- STEP 2: Add new familiar ---")
        test_familiar = {
            "colaborador_id": COLABORADOR_ID,
            "nome_completo": f"TEST_FluxoCompleto_{uuid.uuid4().hex[:6]}",
            "cpf": "999.888.777-66",
            "data_nascimento": "1998-03-25",
            "parentesco": "Pai/Mãe",
            "telefone": "(11) 91234-5678"
        }
        
        add_response = requests.post(
            f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/adicionar",
            json=test_familiar
        )
        assert add_response.status_code in [200, 201], f"Failed to add: {add_response.text}"
        familiar_id = add_response.json()["familiar"]["id"]
        print(f"Added familiar: {familiar_id}")
        
        # 3. Verify in list
        print("\n--- STEP 3: Verify familiar in list ---")
        list_response = requests.get(f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/{COLABORADOR_ID}")
        assert list_response.status_code == 200
        new_count = list_response.json()["total"]
        assert new_count == initial_count + 1, f"Count should increase by 1: {initial_count} -> {new_count}"
        print(f"Familiares count after add: {new_count}")
        
        # Verify data persisted correctly
        familiares = list_response.json()["familiares"]
        added_familiar = next((f for f in familiares if f["id"] == familiar_id), None)
        assert added_familiar is not None, "Added familiar should be in list"
        assert added_familiar["nome_completo"] == test_familiar["nome_completo"]
        assert added_familiar["parentesco"] == test_familiar["parentesco"]
        
        # 4. Check billing
        print("\n--- STEP 4: Check billing ---")
        billing_response = requests.get(f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/cobranca/{COLABORADOR_ID}")
        assert billing_response.status_code == 200
        billing = billing_response.json()
        expected_total = new_count * 19.90
        assert billing["valor_total"] == expected_total, f"Valor total should be {expected_total}"
        print(f"Billing total: R$ {billing['valor_total']:.2f}")
        
        # 5. Remove familiar
        print("\n--- STEP 5: Remove familiar ---")
        delete_response = requests.delete(f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/{familiar_id}")
        assert delete_response.status_code == 200
        print(f"Removed familiar: {familiar_id}")
        
        # 6. Verify removed
        print("\n--- STEP 6: Verify removal ---")
        final_response = requests.get(f"{BASE_URL}/api/portal-colaborador/telemedicina/familiares/{COLABORADOR_ID}")
        assert final_response.status_code == 200
        final_count = final_response.json()["total"]
        assert final_count == initial_count, f"Count should be back to initial: {initial_count}"
        print(f"Final familiares count: {final_count}")
        
        print("\n=== COMPLETE FLOW TEST PASSED ===")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

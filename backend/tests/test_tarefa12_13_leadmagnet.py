"""
Test Suite for TAREFA 12 & 13 - Lead Magnet Planner NR-1
Tests: Landing page, form submission, PDF download, email sequences
"""
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestPlannerPDFDownload:
    """Test PDF download endpoint"""
    
    def test_planner_pdf_download_returns_200(self):
        """GET /api/public/planner-pdf should return 200"""
        response = requests.get(f"{BASE_URL}/api/public/planner-pdf")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✅ PDF download endpoint returns 200")
    
    def test_planner_pdf_content_type(self):
        """PDF should have correct content-type"""
        response = requests.get(f"{BASE_URL}/api/public/planner-pdf")
        assert response.status_code == 200
        content_type = response.headers.get('content-type', '')
        assert 'application/pdf' in content_type, f"Expected application/pdf, got {content_type}"
        print("✅ PDF has correct content-type: application/pdf")
    
    def test_planner_pdf_has_filename(self):
        """PDF should have filename in content-disposition"""
        response = requests.get(f"{BASE_URL}/api/public/planner-pdf")
        assert response.status_code == 200
        content_disp = response.headers.get('content-disposition', '')
        assert 'planner-nr1-2026.pdf' in content_disp, f"Expected filename planner-nr1-2026.pdf, got {content_disp}"
        print("✅ PDF has correct filename: planner-nr1-2026.pdf")
    
    def test_planner_pdf_is_valid(self):
        """PDF content should start with %PDF-"""
        response = requests.get(f"{BASE_URL}/api/public/planner-pdf")
        assert response.status_code == 200
        content = response.content
        assert content[:5] == b'%PDF-', "PDF content should start with %PDF-"
        assert len(content) > 5000, f"PDF should have substantial content, got {len(content)} bytes"
        print(f"✅ PDF is valid and has {len(content)} bytes")


class TestLeadCreation:
    """Test lead creation endpoint"""
    
    def test_create_lead_success(self):
        """POST /api/leads/planner should create lead successfully"""
        unique_email = f"test_lead_{int(time.time())}@example.com"
        payload = {
            "nome": "Test Lead",
            "email": unique_email,
            "whatsapp": "11999998888",
            "perfil": "empresa",
            "empresa": "Test Company",
            "cidade": "São Paulo",
            "uf": "SP",
            "aceite_lgpd": True
        }
        response = requests.post(f"{BASE_URL}/api/leads/planner", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get("success") == True, "Response should have success=True"
        assert "lead_id" in data, "Response should contain lead_id"
        assert "download_url" in data, "Response should contain download_url"
        print(f"✅ Lead created successfully with ID: {data['lead_id']}")
        return data["lead_id"]
    
    def test_create_lead_without_lgpd(self):
        """Lead without LGPD should still be created but no email sequence"""
        unique_email = f"test_no_lgpd_{int(time.time())}@example.com"
        payload = {
            "nome": "Test No LGPD",
            "email": unique_email,
            "whatsapp": "11999997777",
            "perfil": "contabilidade",
            "aceite_lgpd": False
        }
        response = requests.post(f"{BASE_URL}/api/leads/planner", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data.get("success") == True
        print("✅ Lead without LGPD created successfully")
    
    def test_create_lead_validation_email(self):
        """Invalid email should return validation error"""
        payload = {
            "nome": "Test Invalid",
            "email": "invalid-email",
            "whatsapp": "11999996666",
            "perfil": "empresa",
            "aceite_lgpd": True
        }
        response = requests.post(f"{BASE_URL}/api/leads/planner", json=payload)
        assert response.status_code == 422, f"Expected 422 for invalid email, got {response.status_code}"
        print("✅ Invalid email returns 422 validation error")
    
    def test_create_lead_missing_required_fields(self):
        """Missing required fields should return validation error"""
        payload = {
            "nome": "Test Missing",
            # Missing email, whatsapp, perfil
            "aceite_lgpd": True
        }
        response = requests.post(f"{BASE_URL}/api/leads/planner", json=payload)
        assert response.status_code == 422, f"Expected 422 for missing fields, got {response.status_code}"
        print("✅ Missing required fields returns 422 validation error")


class TestLeadsList:
    """Test leads list endpoint"""
    
    def test_list_planner_leads(self):
        """GET /api/leads/planner/list should return leads"""
        response = requests.get(f"{BASE_URL}/api/leads/planner/list")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "leads" in data, "Response should contain leads array"
        assert "total" in data, "Response should contain total count"
        assert isinstance(data["leads"], list), "leads should be a list"
        print(f"✅ Leads list returned {data['total']} leads")


class TestEmailSequences:
    """Test email sequence endpoints"""
    
    def test_get_email_sequences(self):
        """GET /api/automation/email-sequences should return sequences"""
        response = requests.get(f"{BASE_URL}/api/automation/email-sequences")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "sequences" in data, "Response should contain sequences array"
        assert "stats" in data, "Response should contain stats"
        
        stats = data["stats"]
        assert "total" in stats, "Stats should contain total"
        assert "pending" in stats, "Stats should contain pending"
        assert "sent" in stats, "Stats should contain sent"
        assert "cancelled" in stats, "Stats should contain cancelled"
        print(f"✅ Email sequences: total={stats['total']}, pending={stats['pending']}, sent={stats['sent']}")
    
    def test_get_email_sequences_filtered_by_status(self):
        """GET /api/automation/email-sequences?status=pending should filter"""
        response = requests.get(f"{BASE_URL}/api/automation/email-sequences?status=pending")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        sequences = data.get("sequences", [])
        for seq in sequences:
            assert seq.get("status") == "pending", f"All sequences should be pending, got {seq.get('status')}"
        print(f"✅ Filtered sequences by status=pending: {len(sequences)} results")
    
    def test_process_email_sequences(self):
        """POST /api/automation/process-email-sequences should process pending emails"""
        response = requests.post(f"{BASE_URL}/api/automation/process-email-sequences")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "processed" in data, "Response should contain processed count"
        assert "sent" in data, "Response should contain sent count"
        assert "cancelled" in data, "Response should contain cancelled count"
        assert "timestamp" in data, "Response should contain timestamp"
        print(f"✅ Processed sequences: processed={data['processed']}, sent={data['sent']}, cancelled={data['cancelled']}")


class TestCancelSequence:
    """Test cancel sequence endpoint"""
    
    def test_cancel_sequence_for_lead(self):
        """POST /api/automation/cancel-sequence/{lead_id} should cancel pending emails"""
        # First create a lead with LGPD to generate sequences
        unique_email = f"test_cancel_{int(time.time())}@example.com"
        payload = {
            "nome": "Test Cancel",
            "email": unique_email,
            "whatsapp": "11999995555",
            "perfil": "empresa",
            "aceite_lgpd": True
        }
        create_response = requests.post(f"{BASE_URL}/api/leads/planner", json=payload)
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        
        # Cancel the sequence
        cancel_response = requests.post(f"{BASE_URL}/api/automation/cancel-sequence/{lead_id}")
        assert cancel_response.status_code == 200, f"Expected 200, got {cancel_response.status_code}"
        
        data = cancel_response.json()
        assert data.get("success") == True, "Response should have success=True"
        assert "cancelled_count" in data, "Response should contain cancelled_count"
        print(f"✅ Cancelled {data['cancelled_count']} sequences for lead {lead_id}")
    
    def test_cancel_sequence_nonexistent_lead(self):
        """Cancel sequence for non-existent lead should return success with 0 cancelled"""
        response = requests.post(f"{BASE_URL}/api/automation/cancel-sequence/nonexistent-lead-id")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert data.get("success") == True
        assert data.get("cancelled_count") == 0, "Should cancel 0 for non-existent lead"
        print("✅ Cancel for non-existent lead returns success with 0 cancelled")


class TestEmailSequenceCreation:
    """Test that email sequences are created correctly when LGPD is accepted"""
    
    def test_sequences_created_with_lgpd(self):
        """When LGPD is accepted, 4 email sequences should be created (steps 1-4)"""
        unique_email = f"test_seq_{int(time.time())}@example.com"
        payload = {
            "nome": "Test Sequence",
            "email": unique_email,
            "whatsapp": "11999994444",
            "perfil": "empresa",
            "aceite_lgpd": True
        }
        
        # Create lead
        create_response = requests.post(f"{BASE_URL}/api/leads/planner", json=payload)
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        
        # Check sequences were created
        seq_response = requests.get(f"{BASE_URL}/api/automation/email-sequences")
        assert seq_response.status_code == 200
        
        sequences = seq_response.json().get("sequences", [])
        lead_sequences = [s for s in sequences if s.get("lead_id") == lead_id]
        
        # Should have 4 sequences (steps 1, 2, 3, 4 - step 0 is sent immediately)
        assert len(lead_sequences) == 4, f"Expected 4 sequences, got {len(lead_sequences)}"
        
        # Verify steps
        steps = sorted([s.get("step") for s in lead_sequences])
        assert steps == [1, 2, 3, 4], f"Expected steps [1, 2, 3, 4], got {steps}"
        
        # Verify all are pending
        for seq in lead_sequences:
            assert seq.get("status") == "pending", f"Sequence should be pending, got {seq.get('status')}"
        
        print(f"✅ Created 4 email sequences for lead {lead_id} with steps {steps}")
    
    def test_no_sequences_without_lgpd(self):
        """When LGPD is not accepted, no email sequences should be created"""
        unique_email = f"test_no_seq_{int(time.time())}@example.com"
        payload = {
            "nome": "Test No Sequence",
            "email": unique_email,
            "whatsapp": "11999993333",
            "perfil": "contabilidade",
            "aceite_lgpd": False
        }
        
        # Create lead
        create_response = requests.post(f"{BASE_URL}/api/leads/planner", json=payload)
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        
        # Check sequences
        seq_response = requests.get(f"{BASE_URL}/api/automation/email-sequences")
        assert seq_response.status_code == 200
        
        sequences = seq_response.json().get("sequences", [])
        lead_sequences = [s for s in sequences if s.get("lead_id") == lead_id]
        
        # Should have 0 sequences
        assert len(lead_sequences) == 0, f"Expected 0 sequences without LGPD, got {len(lead_sequences)}"
        print(f"✅ No sequences created for lead without LGPD acceptance")


class TestLeadDataPersistence:
    """Test that lead data is correctly persisted"""
    
    def test_lead_data_persisted_correctly(self):
        """Lead data should be persisted with all fields"""
        unique_email = f"test_persist_{int(time.time())}@example.com"
        payload = {
            "nome": "Test Persist",
            "email": unique_email,
            "whatsapp": "11999992222",
            "perfil": "representante",
            "empresa": "Persist Company",
            "cidade": "Rio de Janeiro",
            "uf": "RJ",
            "aceite_lgpd": True
        }
        
        # Create lead
        create_response = requests.post(f"{BASE_URL}/api/leads/planner", json=payload)
        assert create_response.status_code == 200
        lead_id = create_response.json()["lead_id"]
        
        # Get leads list and find our lead
        list_response = requests.get(f"{BASE_URL}/api/leads/planner/list")
        assert list_response.status_code == 200
        
        leads = list_response.json().get("leads", [])
        our_lead = next((l for l in leads if l.get("id") == lead_id), None)
        
        assert our_lead is not None, f"Lead {lead_id} not found in list"
        assert our_lead.get("nome") == payload["nome"], "Nome should match"
        assert our_lead.get("email") == payload["email"], "Email should match"
        assert our_lead.get("whatsapp") == payload["whatsapp"], "WhatsApp should match"
        assert our_lead.get("perfil") == payload["perfil"], "Perfil should match"
        assert our_lead.get("empresa") == payload["empresa"], "Empresa should match"
        assert our_lead.get("cidade") == payload["cidade"], "Cidade should match"
        assert our_lead.get("uf") == payload["uf"], "UF should match"
        assert our_lead.get("aceite_lgpd") == payload["aceite_lgpd"], "LGPD acceptance should match"
        assert our_lead.get("tipo") == "LEAD_PLANNER", "Tipo should be LEAD_PLANNER"
        assert our_lead.get("origem") == "PLANNER", "Origem should be PLANNER"
        assert our_lead.get("stage") == "novo", "Stage should be novo"
        
        print(f"✅ Lead data persisted correctly with all fields")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

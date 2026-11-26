const assert = require('assert');

// Simple fetch wrapper
async function apiCall(path, method = 'GET', data = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  
  const options = { method, headers };
  if (data) options.body = JSON.stringify(data);
  
  const res = await fetch(`http://localhost:8080/api/v1${path}`, options);
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch(e) { json = text; }
  return { status: res.status, data: json };
}

async function runTests() {
  console.log("Starting End-to-End Tests...");
  let failCount = 0;

  function report(name, pass, msg = '') {
    if (pass) {
      console.log(`✅ PASS: ${name}`);
    } else {
      console.log(`❌ FAIL: ${name} - ${msg}`);
      failCount++;
    }
  }

  try {
    // 1. Auth Login
    let res = await apiCall('/auth/login', 'POST', { identifier: 'doctor@test.com', password: 'Test@123' });
    const doctorToken = res.data.token;
    const doctorId = res.data.userId;
    
    res = await apiCall('/auth/login', 'POST', { identifier: 'patient@test.com', password: 'Test@123' });
    const patientToken = res.data.token;
    const patientId = res.data.userId;
    
    report("Auth Login", doctorToken && patientToken);

    // 2. Doctor fetches patient workspace (GET /doctor/patients/{id})
    res = await apiCall(`/health-records/patient/${patientId}`, 'GET', null, doctorToken);
    report("Doctor fetches Health Records", res.status === 200);
    
    let existingGeneralCheckup = (res.data.data || []).find(r => r.type === 'GENERAL_CHECKUP');

    // 3. Create Consultation (Test 1 & 5)
    const consultationPayload = {
      patientId: patientId,
      doctorId: doctorId,
      appointmentId: "dummy-appt-" + Date.now(),
      symptoms: ["Headache", "Fever"],
      observations: "Patient looks tired",
      primaryDiagnosis: "Viral Fever",
      severity: "MILD",
      clinicalNotes: "Monitor for 3 days",
      vitals: {
        bloodPressure: "140/90",
        pulse: 82,
        oxygenSaturation: 98,
        temperature: 37,
        sugar: 180
      },
      status: "COMPLETED"
    };

    res = await apiCall('/consultations', 'POST', consultationPayload, doctorToken);
    const consultationId1 = res.data.data.id;
    report("Test 1: Doctor creates Consultation with Vitals", res.status === 201 || res.status === 200, res.status);
    
    // 4. Verify Single Source of Truth (Test 2)
    // The health record should be updated with the vitals
    res = await apiCall(`/health-records/patient/${patientId}`, 'GET', null, doctorToken);
    let generalCheckup = (res.data.data || []).find(r => r.type === 'GENERAL_CHECKUP');
    
    const vitalsSyncPass = generalCheckup 
        && generalCheckup.vitals 
        && generalCheckup.vitals.bloodPressure === "140/90"
        && generalCheckup.vitals.sugar === 180;
        
    report("Test 2: Single Source of Truth (Health Record updated)", vitalsSyncPass, JSON.stringify(generalCheckup));

    // 5. Patient Workspace Permissions (Test 3)
    // Try to update vitals as Patient
    const maliciousPayload = {
        ...generalCheckup,
        vitals: {
            ...generalCheckup.vitals,
            bloodPressure: "120/80", // trying to spoof
            sugar: 100
        }
    };
    
    res = await apiCall(`/health-records/${generalCheckup.id}`, 'PUT', maliciousPayload, patientToken);
    
    // Check if the backend either rejected it (403) or stripped the vitals (200 but no change)
    let patientProtectedPass = false;
    if (res.status === 403) {
       patientProtectedPass = true;
    } else if (res.status === 200) {
       // Refetch and check if it actually changed
       res = await apiCall(`/health-records/patient/${patientId}`, 'GET', null, doctorToken);
       const refetched = (res.data.data || []).find(r => r.type === 'GENERAL_CHECKUP');
       if (refetched.vitals.sugar === 180 && refetched.vitals.bloodPressure === "140/90") {
           patientProtectedPass = true; // It successfully stripped it
       }
    }
    report("Test 3: Patient Permissions (Reject clinical update)", patientProtectedPass, res.status);

    // 6. Test Patient can edit allowed fields
    const validPatientPayload = {
        ...generalCheckup,
        height: 175,
        weight: 75,
        lifestyle: "Active"
    };
    res = await apiCall(`/health-records/${generalCheckup.id}`, 'PUT', validPatientPayload, patientToken);
    report("Test 3b: Patient can edit non-clinical fields", res.status === 200, res.status);


    // 7. Test Consultation Separation (Test 5)
    const consultationPayload2 = {
        patientId: patientId,
        doctorId: doctorId,
        appointmentId: "dummy-appt-2-" + Date.now(),
        symptoms: ["Cough"],
        primaryDiagnosis: "Common Cold",
        status: "COMPLETED"
    };
    res = await apiCall('/consultations', 'POST', consultationPayload2, doctorToken);
    const consultationId2 = res.data.data.id;
    
    // Fetch both to ensure they are separate
    let c1 = await apiCall(`/consultations/${consultationId1}`, 'GET', null, doctorToken);
    let c2 = await apiCall(`/consultations/${consultationId2}`, 'GET', null, doctorToken);
    
    const separationPass = c1.data.data.primaryDiagnosis === "Viral Fever" && c2.data.data.primaryDiagnosis === "Common Cold";
    report("Test 5: Consultation Separation", separationPass);


    // 8. Test CDSS ML Context (Test 6)
    res = await apiCall(`/patient-context/${patientId}`, 'GET', null, doctorToken);
    const mlContext = res.data.data || res.data;
    // Context builder should fetch from GENERAL_CHECKUP vitals
    const mlContextPass = mlContext.blood_pressure === "140/90" || mlContext.systolic_bp === 140 || mlContext.blood_sugar === 180;
    report("Test 6: ML/CDSS sees updated vitals", mlContextPass, JSON.stringify(mlContext));

    // 9. Dashboard feed (Test 7)
    res = await apiCall(`/consultations/patient/${patientId}`, 'GET', null, patientToken);
    const completedFeedPass = res.data.data && res.data.data.every(c => c.status === 'COMPLETED');
    report("Test 7: Dashboard shows completed", completedFeedPass);

  } catch(e) {
    console.error("Test Exception:", e);
    failCount++;
  }

  console.log(`\nTests finished. ${failCount} failures.`);
  process.exit(failCount === 0 ? 0 : 1);
}

runTests();

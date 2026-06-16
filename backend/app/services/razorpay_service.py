import random
import string
import json
import base64
import urllib.request
import urllib.error
from fastapi import HTTPException, status
from app.core.config import settings

def generate_mock_id(prefix: str, length: int = 14) -> str:
    chars = string.ascii_lowercase + string.digits
    rand_str = "".join(random.choice(chars) for _ in range(length))
    return f"{prefix}_{rand_str}"

def make_razorpay_post(url: str, payload: dict, key_id: str, key_secret: str) -> dict:
    auth_str = f"{key_id}:{key_secret}"
    auth_b64 = base64.b64encode(auth_str.encode('utf-8')).decode('utf-8')
    
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode('utf-8'),
        headers={
            'Content-Type': 'application/json',
            'Authorization': f"Basic {auth_b64}"
        },
        method='POST'
    )
    
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            res_body = response.read().decode('utf-8')
            return json.loads(res_body)
    except urllib.error.HTTPError as e:
        err_body = e.read().decode('utf-8')
        try:
            err_json = json.loads(err_body)
            err_msg = err_json.get("error", {}).get("description", f"HTTP Error {e.code}")
        except Exception:
            err_msg = f"HTTP Error {e.code}: {e.reason}"
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Razorpay API error: {err_msg}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to connect to Razorpay Gateway: {str(e)}"
        )

def process_payout_flow(
    user_name: str,
    user_email: str,
    user_phone: str,
    employee_id: int,
    amount: float,
    bank_details: dict,
    is_advance: bool,
    reference_id: str
) -> dict:
    key_id = settings.RAZORPAY_KEY_ID
    key_secret = settings.RAZORPAY_KEY_SECRET
    account_number = settings.RAZORPAY_ACCOUNT_NUMBER

    is_simulated = True
    if key_id and key_secret and account_number:
        if not (key_id.startswith("rzp_test_invalid") or key_id == "placeholder" or key_id.strip() == ""):
            is_simulated = False

    if is_simulated:
        # Simulation Mode
        payout_id = generate_mock_id("pout_sim")
        utr = f"UTR_SIM_{''.join(random.choice(string.digits) for _ in range(12))}"
        
        print(f"[RAZORPAY SIMULATION] Payout initiated for Employee ID {employee_id} ({user_name})")
        print(f"  - Amount: INR {amount}")
        print(f"  - Target: {bank_details}")
        print(f"  - Generated Payout ID: {payout_id}")
        print(f"  - Generated UTR: {utr}")
        
        return {
            "payout_id": payout_id,
            "status": "processed",
            "utr": utr,
            "simulated": True
        }

    # Real RazorpayX Payout Integration
    # 1. Create or Find Contact
    contact_payload = {
        "name": user_name,
        "email": user_email,
        "contact": user_phone or "9999999999",
        "type": "employee",
        "reference_id": f"emp_{employee_id}"
    }
    
    contact_res = make_razorpay_post(
        "https://api.razorpay.com/v1/contacts",
        contact_payload,
        key_id,
        key_secret
    )
    contact_id = contact_res.get("id")
    
    # 2. Create Fund Account
    upi_id = bank_details.get("upi_id")
    account_number_beneficiary = bank_details.get("account_number")
    ifsc_code = bank_details.get("ifsc_code")
    
    fund_payload = {
        "contact_id": contact_id
    }
    
    if upi_id:
        fund_payload["account_type"] = "vpa"
        fund_payload["vpa"] = {"address": upi_id}
        mode = "UPI"
    elif account_number_beneficiary and ifsc_code:
        fund_payload["account_type"] = "bank_account"
        fund_payload["bank_account"] = {
            "name": user_name,
            "ifsc": ifsc_code,
            "account_number": account_number_beneficiary
        }
        mode = "IMPS"
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Employee bank details must contain a valid Bank Account + IFSC or UPI ID for Razorpay payout."
        )
        
    fund_res = make_razorpay_post(
        "https://api.razorpay.com/v1/fund_accounts",
        fund_payload,
        key_id,
        key_secret
    )
    fund_account_id = fund_res.get("id")
    
    # 3. Create Payout
    payout_payload = {
        "account_number": account_number,
        "fund_account_id": fund_account_id,
        "amount": int(amount * 100), # amount in paise
        "currency": "INR",
        "mode": mode,
        "purpose": "salary" if is_advance else "reimbursement",
        "queue_if_low_balance": True,
        "reference_id": reference_id,
        "narration": f"Expense Release #{reference_id}"
    }
    
    payout_res = make_razorpay_post(
        "https://api.razorpay.com/v1/payouts",
        payout_payload,
        key_id,
        key_secret
    )
    
    payout_id = payout_res.get("id")
    payout_status = payout_res.get("status")
    utr = payout_res.get("utr")
    
    return {
        "payout_id": payout_id,
        "status": payout_status,
        "utr": utr,
        "simulated": False
    }

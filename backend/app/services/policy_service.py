from typing import List, Dict, Any

# Standard policy limits in INR (₹)
POLICY_LIMITS = {
    "FOOD": 1000.00,
    "MEALS": 1000.00,
    "ACCOMMODATION": 5000.00,
    "HOTEL": 5000.00,
    "FUEL": 2000.00,
    "INTERNET": 1500.00,
    "MEDICAL": 10000.00,
    "TRAVEL": 15000.00,
    "SOFTWARE": 8000.00,
    "OFFICE SUPPLIES": 3000.00,
    "TRAINING": 20000.00
}

def check_item_policy(category: str, amount: float) -> Dict[str, Any]:
    cat = category.upper().strip()
    limit = POLICY_LIMITS.get(cat)
    
    if limit is not None and amount > limit:
        exceeded_by = amount - limit
        return {
            "has_violation": True,
            "category": category,
            "amount": amount,
            "limit": limit,
            "exceeded_by": exceeded_by,
            "message": f"Policy Violation: {category.title()} Limit is ₹{limit:.2f}. Exceeded by ₹{exceeded_by:.2f}."
        }
        
    return {"has_violation": False}

def check_claim_policies(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    violations = []
    for item in items:
        # Check individual item limit
        res = check_item_policy(item.get("category", "OTHER"), float(item.get("amount", 0)))
        if res["has_violation"]:
            violations.append(res)
    return violations

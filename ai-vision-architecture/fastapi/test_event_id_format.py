import random
import string

def generate_event_id(event_type='other'):
    """Generate a unique event ID in format prefix - XXXX (numeric)"""
    type_prefix_map = {
        'birthday': 'brd',
        'corporate': 'crp',
        'wedding': 'wdg'
    }
    
    # Determine prefix based on event_type
    et_lower = str(event_type).lower()
    prefix = 'oth'
    for key, pfx in type_prefix_map.items():
        if key in et_lower:
            prefix = pfx
            break
            
    suffix = ''.join(random.choices(string.digits, k=4))
    return f"{prefix} - {suffix}"

def test_formats():
    test_cases = [
        ('birthday', 'brd'),
        ('Birthday Party', 'brd'),
        ('corporate', 'crp'),
        ('Corporate Event', 'crp'),
        ('wedding', 'wdg'),
        ('Wedding Ceremony', 'wdg'),
        ('other', 'oth'),
        ('anything else', 'oth'),
        (None, 'oth')
    ]
    
    print("Testing Event ID Formatting...")
    print("-" * 30)
    for event_type, expected_prefix in test_cases:
        eid = generate_event_id(event_type)
        prefix = eid.split(' - ')[0]
        suffix = eid.split(' - ')[1]
        
        status = "PASS" if prefix == expected_prefix and suffix.isdigit() and len(suffix) == 4 else "FAIL"
        print(f"Type: {str(event_type):<20} | ID: {eid:<12} | Status: {status}")

if __name__ == "__main__":
    test_formats()

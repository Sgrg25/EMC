import os
import re
from collections import defaultdict, deque

def analyze_dependencies(backend_dir):
    all_files = set()
    imports_map = defaultdict(set)
    
    module_to_file = {}
    
    for root, _, files in os.walk(backend_dir):
        if 'venv' in root or '__pycache__' in root:
            continue
        for file in files:
            if file.endswith('.py') or file.endswith('.js') or file.endswith('.sql'):
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, backend_dir).replace('\\', '/')
                all_files.add(rel_path)
                
                if file.endswith('.py'):
                    mod_name = rel_path.replace('.py', '').replace('/', '.')
                    if mod_name.endswith('.__init__'):
                        mod_name = mod_name[:-9]
                    module_to_file[mod_name] = rel_path
                    if '/' not in rel_path:
                        module_to_file[file.replace('.py', '')] = rel_path

    import_re = re.compile(r'^(?:from\s+([A-Za-z0-9_\.]+)\s+import|import\s+([A-Za-z0-9_\.]+))', re.MULTILINE)
    js_call_re = re.compile(r'[\'"]([A-Za-z0-9_]+\.js)[\'"]')
    
    for f in all_files:
        if not f.endswith('.py'):
            continue
            
        full_path = os.path.join(backend_dir, f)
        try:
            with open(full_path, 'r', encoding='utf-8') as file_obj:
                content = file_obj.read()
                
                for match in import_re.finditer(content):
                    imported_module = match.group(1) or match.group(2)
                    parts = imported_module.split('.')
                    for i in range(len(parts), 0, -1):
                        sub_mod = '.'.join(parts[:i])
                        if sub_mod in module_to_file:
                            imports_map[f].add(module_to_file[sub_mod])
                            break
                            
                for match in js_call_re.finditer(content):
                    js_file = match.group(1)
                    if js_file in all_files:
                        imports_map[f].add(js_file)
                        
        except Exception as e:
            pass

    def get_reachable(start_file):
        visited = set()
        queue = deque([start_file])
        visited.add(start_file)
        
        while queue:
            curr = queue.popleft()
            for neighbor in imports_map.get(curr, []):
                if neighbor not in visited:
                    visited.add(neighbor)
                    queue.append(neighbor)
        return visited

    general_api_files = get_reachable('general_api/main.py')
    general_api_files.add('general_api/main.py')
    
    ai_api_files = get_reachable('ai_api/main.py')
    ai_api_files.add('ai_api/main.py')
    
    if 'schema.sql' in all_files:
        general_api_files.add('schema.sql')
        ai_api_files.add('schema.sql')
    
    general_only = general_api_files - ai_api_files
    ai_only = ai_api_files - general_api_files
    common = general_api_files.intersection(ai_api_files)
    
    unreachable = all_files - general_api_files - ai_api_files
    
    # Exclude the script itself
    if 'analyze_deps.py' in unreachable: unreachable.remove('analyze_deps.py')
    
    with open('deps_results.txt', 'w', encoding='utf-8') as out:
        out.write("=== ONLY GENERAL API ===\n")
        for f in sorted(list(general_only)): out.write(f + '\n')
        out.write("\n=== ONLY AI API ===\n")
        for f in sorted(list(ai_only)): out.write(f + '\n')
        out.write("\n=== COMMON ===\n")
        for f in sorted(list(common)): out.write(f + '\n')
        out.write("\n=== STANDALONE / UNREACHABLE / SCRIPTS ===\n")
        for f in sorted(list(unreachable)): out.write(f + '\n')

if __name__ == '__main__':
    backend_dir = r"d:\sagars_folder\projects\photo-clustering\ai-vision-architecture\backend"
    analyze_dependencies(backend_dir)

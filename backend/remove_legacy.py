#!/usr/bin/env python3
"""
Script para remover blocos de código _legacy do server.py
"""
import re

def find_function_end(lines, start_idx):
    """Encontra o final de uma função Python baseado na indentação"""
    if start_idx >= len(lines):
        return start_idx
    
    # Pega a indentação da linha do decorator
    first_line = lines[start_idx]
    base_indent = len(first_line) - len(first_line.lstrip())
    
    i = start_idx + 1
    while i < len(lines):
        line = lines[i]
        if not line.strip():  # Linha vazia
            i += 1
            continue
        
        current_indent = len(line) - len(line.lstrip())
        
        # Se encontramos uma linha com indentação igual ou menor que o decorator
        # e que não é continuação (não começa com espaço ou @)
        if current_indent <= base_indent and line.strip():
            # Verifica se é o início de uma nova definição
            if line.strip().startswith('@') or line.strip().startswith('def ') or line.strip().startswith('async def ') or line.strip().startswith('class ') or line.strip().startswith('#'):
                return i
        i += 1
    
    return i

def remove_legacy_blocks(content):
    """Remove blocos de funções _legacy"""
    lines = content.split('\n')
    result_lines = []
    i = 0
    removed_count = 0
    
    while i < len(lines):
        line = lines[i]
        
        # Verifica se é um decorator com _legacy
        if '@api_router.' in line and '_legacy' in line:
            # Encontra o fim da função
            end_idx = find_function_end(lines, i)
            print(f"Removendo bloco nas linhas {i+1}-{end_idx} ({line.strip()[:60]}...)")
            removed_count += 1
            i = end_idx
            continue
        
        # Verifica se é uma função async def com _legacy
        if ('async def ' in line or 'def ') and '_legacy' in line and '@' not in line:
            # Essa função provavelmente já foi incluída por um decorator
            # ou é uma função auxiliar _legacy
            end_idx = find_function_end(lines, i)
            print(f"Removendo função nas linhas {i+1}-{end_idx} ({line.strip()[:50]}...)")
            removed_count += 1
            i = end_idx
            continue
        
        result_lines.append(line)
        i += 1
    
    print(f"\nTotal de blocos removidos: {removed_count}")
    return '\n'.join(result_lines)

if __name__ == "__main__":
    with open('/app/backend/server.py', 'r') as f:
        content = f.read()
    
    print(f"Tamanho original: {len(content.split(chr(10)))} linhas\n")
    
    new_content = remove_legacy_blocks(content)
    
    print(f"\nTamanho final: {len(new_content.split(chr(10)))} linhas")
    
    with open('/app/backend/server.py', 'w') as f:
        f.write(new_content)
    
    print("Arquivo atualizado!")

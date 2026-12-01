"""Send a Python file to the locally running Blender MCP extension."""
import json, socket, sys
from pathlib import Path
with socket.create_connection(('localhost', 9876), timeout=120) as sock:
    sock.sendall((json.dumps({'type': 'execute', 'strict_json': True, 'code': '__file__ = ' + repr(str(Path(sys.argv[1]).resolve())) + '\n' + Path(sys.argv[1]).read_text()})+'\0').encode())
    data = b''
    while b'\0' not in data:
        part = sock.recv(65536)
        if not part:
            raise RuntimeError('Blender closed the connection')
        data += part
    response = json.loads(data.split(b'\0')[0])
    print(json.dumps(response, indent=2))
    if response['status'] != 'ok':
        sys.exit(1)

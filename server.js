const http=require('http'),fs=require('fs'),path=require('path');
const root=process.cwd();
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.wav':'audio/wav','.ogg':'audio/ogg'};
http.createServer((req,res)=>{let u=decodeURIComponent(req.url.split('?')[0]);if(u==='/' )u='/index.html';const p=path.normalize(path.join(root,u));if(!p.startsWith(root)){res.writeHead(403);return res.end()}fs.readFile(p,(e,d)=>{if(e){res.writeHead(404);return res.end('Not found')}res.setHeader('Content-Type',types[path.extname(p)]||'application/octet-stream');res.end(d)})}).listen(3002,'0.0.0.0',()=>console.log('Server on 3002'));

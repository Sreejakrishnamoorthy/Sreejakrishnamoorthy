import http from 'node:http';
import fs from 'node:fs/promises';
const file=new URL('../preview.html',import.meta.url);
http.createServer(async(req,res)=>{if(req.url!=='/'){res.writeHead(404);res.end();return;}res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await fs.readFile(file));}).listen(4173,'127.0.0.1',()=>console.log('Preview: http://localhost:4173'));

import {get} from '@vercel/blob';
import {createHash} from 'node:crypto';
import {getReadyDb} from '../../../../../lib/db';

export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;const rows=await (await getReadyDb()).query(`SELECT image_url,image_type FROM discussions WHERE id=$1 AND status='VISIBLE' AND image_url IS NOT NULL LIMIT 1`,[id]);
 if(!rows.length)return new Response('Image not found',{status:404});
 const cacheControl='public, max-age=300, stale-while-revalidate=86400';
 const etag='"'+createHash('sha256').update(String(rows[0].image_url)).digest('hex')+'"';
 if(request.headers.get('if-none-match')===etag)return new Response(null,{status:304,headers:{ETag:etag,'Cache-Control':cacheControl}});
 const result=await get(String(rows[0].image_url),{access:'private'});if(result?.statusCode!==200)return new Response('Image not found',{status:404});
 return new Response(result.stream,{headers:{'Content-Type':String(rows[0].image_type||'application/octet-stream'),ETag:etag,'Content-Length':String(result.blob.size),'Cache-Control':cacheControl,'X-Content-Type-Options':'nosniff'}});
}

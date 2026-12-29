// Standalone API for shops already hosted on a separate domain.
import {onRequest} from './functions/api/stats.js'
import schema from './schema.sql'

const tables=schema.replace(/^--.*$/gm,'').split(';').map(s=>s.trim()).filter(Boolean)
let prepared
async function ensureTables(db) {
  // Run idempotent schema creation on the first authorized sync per isolate.
  if (!prepared) prepared=db.batch(tables.map(sql=>db.prepare(sql)))
    .catch(error=>{prepared=null;throw error})
  await prepared
}

export default {
  async fetch(request,env,ctx) {
    const path=new URL(request.url).pathname
    if (path==='/' && request.method==='GET') {
      const keyReady=Boolean(env.SYNC_KEY && env.SYNC_KEY.length>=32)
      let ready=false
      if(env.DB) {
        const row=await env.DB.prepare(
          "SELECT count(*) n FROM sqlite_master WHERE type='table' AND name IN ('players','player_extra')"
        ).first()
        ready=row.n===2
      }
      return Response.json({service:'MawiStat',database:!!env.DB,tables:ready,syncKeyConfigured:keyReady},
        {headers:{'Cache-Control':'no-store'}})
    }
    if (path!=='/api/stats') return new Response('Not found',{status:404})
    if (env.DB && request.method==='POST' && env.SYNC_KEY?.length>=32 &&
        request.headers.get('Authorization')==='Bearer '+env.SYNC_KEY) {
      await ensureTables(env.DB)
    }
    try {
      return await onRequest({request,env,waitUntil:task=>ctx.waitUntil(task)})
    } catch(error) {
      if (/no such table: (players|player_extra)\b/i.test(error.message)) {
        return Response.json({error:'Menunggu sinkronisasi pertama MawiStat.'},{status:503})
      }
      throw error
    }
  }
}

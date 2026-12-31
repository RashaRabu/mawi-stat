// Resolve only identities that can be mapped without guessing a Java account by name.
export function identity(player) {
  const uuid=player.id.replaceAll('-','')
  if(player.platform!=='Java' && /^0{16}[a-f0-9]{16}$/.test(uuid)) {
    const xuid=BigInt('0x'+uuid)
    if(xuid>0n) return {source:'geyser',id:String(xuid)}
  }
  if(player.platform!=='Bedrock' && uuid[12]==='4')
    return {source:'mojang',id:uuid}
  return null
}

// Prefer an explicit Floodgate or configured platform. Offline Java UUIDs
// identify the local edition only and cannot be used to query Mojang.
export function platformFor(player) {
  if(player.platform) return player.platform
  if(identity(player)?.source==='geyser') return 'Bedrock'
  if(/^[a-zA-Z0-9_]{3,16}$/.test(player.name) && ['3','4'].includes(player.id[14])) return 'Java'
  return null
}

async function lookup({source,id}) {
  const url=source==='geyser'?'https://api.geysermc.org/v2/skin/'+id:
    'https://sessionserver.mojang.com/session/minecraft/profile/'+id
  // Workers do not inherit a browser user agent. Identify our service to providers.
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),4500)
  let data
  try {
    const response=await fetch(url,{
      redirect:'manual',signal:controller.signal,
      headers:{'Accept':'application/json','User-Agent':'MawiStat/0.3.3 (+https://github.com/RashaRabu/mawi-stat)'}
    })
    if(!response.ok || response.status===204) throw new Error('provider-'+response.status)
    data=await response.json()
  } finally { clearTimeout(timer) }
  if(source==='geyser') {
    const model=typeof data.is_steve==='boolean'?(data.is_steve?'classic':'slim'):undefined
    return {skin:data.texture_id,model} // "hash" is not the Minecraft texture ID
  }
  const value=data.properties?.find(p=>p.name==='textures')?.value
  if(!value || data.id!==id) return null
  const texture=JSON.parse(atob(value)).textures?.SKIN
  const skin=/^https?:\/\/textures\.minecraft\.net\/texture\/([a-f0-9]{32,64})$/.exec(texture?.url)?.[1]
  return {skin,model:texture?.metadata?.model==='slim'?'slim':'classic'}
}

// Called separately so an upstream timeout never delays stats or plugin sync.
export async function resolveSkin(origin,player) {
  if(player.skin) return Response.json({skin:player.skin})
  const account=identity(player)
  if(!account) return Response.json({skin:null})
  const key=new Request(origin+'/skin-cache/v4/'+account.source+'/'+account.id)
  const cache=caches.default
  const cached=await cache.match(key)
  if(cached) return Response.json(await cached.json())
  let texture=null,issue='unavailable'
  try {
    const result=await lookup(account)
    if(typeof result?.skin==='string' && /^[0-9a-f]{32,64}$/.test(result.skin)) texture=result
  } catch(error) {
    if(/^provider-[0-9]{3}$/.test(error.message)) issue=error.message
    else issue=error.name==='AbortError'?'timeout':'fetch-failed'
  }
  const body=texture??{skin:null,issue}
  try {
    await cache.put(key,Response.json(body,{headers:{'Cache-Control':'public, max-age='+(texture?1800:120)}}))
  } catch { /* Cache failure must not hide a valid skin. */ }
  return Response.json(body)
}

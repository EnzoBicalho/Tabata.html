const {parseContributions}=require('../../profile-data.cjs');

const username='EnzoBicalho';
let cached=null;
let pending=null;

async function contributions(){
  if(cached&&Date.now()-Date.parse(cached.updatedAt)<60000)return cached;
  if(!pending)pending=(async()=>{
    const response=await fetch(`https://github.com/users/${username}/contributions`,{
      headers:{'User-Agent':'Enzo-Portfolio','Accept-Language':'en-US'},
      signal:AbortSignal.timeout(12000)
    });
    if(!response.ok)throw new Error(`GitHub returned ${response.status}`);
    cached=parseContributions(await response.text(),username);
    return cached;
  })().finally(()=>{pending=null;});
  return pending;
}

module.exports=async(req,res)=>{
  if(req.method!=='GET'){res.setHeader('Allow','GET');res.status(405).json({error:'Method not allowed'});return;}
  try{
    const data=await contributions();
    res.setHeader('Cache-Control','public, s-maxage=60, stale-while-revalidate=30');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.status(200).json(data);
  }catch{
    res.setHeader('Cache-Control','no-store');
    res.status(503).json({status:'unavailable'});
  }
};

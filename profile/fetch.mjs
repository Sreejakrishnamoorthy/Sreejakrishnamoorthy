import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const dir=path.dirname(fileURLToPath(import.meta.url));
const config=JSON.parse(await fs.readFile(path.join(dir,'config.json'),'utf8'));
const token=process.env.GITHUB_TOKEN;
if (!token) {console.log('No GITHUB_TOKEN. Keeping existing data (or rendering labeled samples).');process.exit(0);}
async function graphql(query,variables){
 const r=await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','User-Agent':'profile-cards'},body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(30000)});
 if(!r.ok) throw new Error('GitHub API HTTP '+r.status);
 const j=await r.json();if(j.errors?.length)throw new Error(j.errors.map(x=>x.message).join('; '));return j.data;
}
const q=`query($login:String!,$cursor:String){user(login:$login){followers{totalCount} contributionsCollection{totalCommitContributions totalPullRequestContributions totalIssueContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}} repositories(first:50,after:$cursor,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false){totalCount pageInfo{hasNextPage endCursor} nodes{stargazerCount languages(first:100,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}}}}`;
let cursor=null,base,stars=0,langs=new Map(),repos=0;
do {
 const {user}=await graphql(q,{login:config.username,cursor});
 if(!user)throw new Error('GitHub user not found');
 base??=user;repos=user.repositories.totalCount;
 for(const repo of user.repositories.nodes){stars+=repo.stargazerCount;for(const {size,node} of repo.languages.edges){const old=langs.get(node.name)||{name:node.name,color:node.color,size:0};old.size+=size;langs.set(node.name,old);}}
 cursor=user.repositories.pageInfo.hasNextPage?user.repositories.pageInfo.endCursor:null;
}while(cursor);
const c=base.contributionsCollection;
const data={sample:false,calendar:c.contributionCalendar,stats:[c.totalCommitContributions,c.totalPullRequestContributions,c.totalIssueContributions,stars,repos],followers:base.followers.totalCount,languages:[...langs.values()].sort((a,b)=>b.size-a.size)};
await fs.mkdir(path.join(dir,'data'),{recursive:true});
await fs.writeFile(path.join(dir,'data/github.json'),JSON.stringify(data));
console.log('GitHub contribution and repository data fetched.');

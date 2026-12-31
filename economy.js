const D=[
["01","KohoLabs Central","IC",5,10,10,400,.5,8,.35,"Tool testing, approved innovation","AI tools, intelligence reports","Strategy and SaaS"],
["02","Genesis","GC",14,20,20,100,.2,15,.1,"Verified learning projects","Courses, Creator Blueprints","Education sales"],
["03","Temple of Wisdom","WC",8,12,10,500,.5,12,.3,"Original knowledge and product validation","WOE, DPIV, licensed resources","Product licensing"],
["04","RISA","KC",8,10,10,100,.2,7,.1,"Approved research and reading contributions","Books, research, author sessions","Membership and licensed products"],
["05","CiN","NC",10,10,10,150,.4,7,.3,"Verified collaborations and mentoring","Network tools and workshops","Membership and collaboration services"],
["06","AfroSamuraiXi","CC",8,10,10,600,.5,6,.4,"Authorized curation and creative campaigns","Cultural products and services","Sponsorship and licensing"],
["07","Production & Guild","FC",12,8,8,3500,2,12,.9,"Accepted client work and production assets","Tools, asset packs, production services","Client contracts"],
["08","Opportunity & Trust","OC",7,8,10,1000,1,6,.8,"Accepted assignments and career milestones","Portfolio resources, skills assessments","Client service and matching fees"],
["09","Civic Eagle Network","Civic",3,5,0,0,0,0,0,"Independent verified civic contributions","Free learning and nonfinancial recognition","Independent funding excluded"],
["10","Story Army","SP",10,10,10,500,1,5,.65,"Verified funded missions","Campaign resources, skill training","Sponsored missions"],
["11","KohoReach","RC",12,5,5,2500,2,15,.85,"Approved clipping and distribution","Distribution services and analytics","Distribution campaigns"],
["12","Treasury & Venture","VC",3,8,10,300,.2,7,.3,"Approved incubation milestones","Business resources and mentoring","Incubation services, not deposits"]
].map(([id,name,credit,weight,points,rate,rev,direct,spend,proof,earn,use,source])=>({id,name,credit,weight,points,rate,rev,direct,spend,proof,earn,use,source}));
const base={active:.6,tasks:5,verify:.8,revenue:1,convert:.35,localSpend:.45,khcSpend:.65,cost:50,localCost:2,creator:.40,ops:.25,localFund:.10,reward:.15,overhead:1};
const scenarios={Base:{...base},Downside:{...base,active:.45,verify:.65,revenue:.35,convert:.60,localSpend:.75,khcSpend:.90},Upside:{...base,active:.75,verify:.90,revenue:1.35,convert:.45,localSpend:.55,khcSpend:.75}};
function simulate(N,p,ds=D){
 if(![100,1000,10000].includes(N))throw Error("unsupported cohort");
 if(Object.values(p).some(x=>!Number.isFinite(x)||x<0)||p.active>1||p.verify>1||p.convert>1||p.localSpend>1||p.khcSpend>1||p.cost<=0||p.localCost<=0||p.creator+p.ops+p.localFund+p.reward>1+1e-9)throw Error("Invalid assumptions");
 const fixed=({100:20000,1000:100000,10000:500000})[N]*p.overhead;
 let unrestricted=2*fixed, reserve=0, local=ds.map(()=>0), localReserve=ds.map(()=>0), stock=ds.map(()=>0);
 const initialCash=unrestricted, flows=ds.map(()=>ds.map(()=>0)), monthly=[], district=ds.map(d=>({...d,verified:0,proofRecords:0,revenue:0,creatorCash:0,issuedLocal:0,spentLocal:0,convertedLocal:0,directK:0,conversionK:0,unfilledK:0,incomingK:0,redeemedCost:0}));
 let weightSum=ds.reduce((s,d)=>s+d.weight,0), spendSum=ds.reduce((s,d)=>s+d.spend,0);
 if(weightSum<=0||spendSum<=0)throw Error("Invalid district weights");
 for(let month=1;month<=12;month++){
  let m={month,active:N*p.active,attempted:N*p.active*p.tasks,verified:0,proofRecords:0,revenue:0,creatorCash:0,ops:0,overhead:fixed,localCost:0,khcCost:0,localIssued:0,localSpent:0,localConverted:0,directK:0,conversionK:0,unfilledK:0,khcSpent:0,openingK:stock.reduce((a,b)=>a+b,0),openingCash:unrestricted+reserve+localReserve.reduce((a,b)=>a+b,0)};
  ds.forEach((d,i)=>{
   const t=district[i], v=m.attempted*d.weight/weightSum*p.verify, revenue=v*d.rev*p.revenue, payout=revenue*p.creator, ops=revenue*p.ops, lr=revenue*p.localFund, kr=revenue*p.reward, points=v*d.points;
   m.verified+=v;m.proofRecords+=v*d.proof;m.revenue+=revenue;m.creatorCash+=payout;m.ops+=ops;m.localIssued+=points;
   t.verified+=v;t.proofRecords+=v*d.proof;t.revenue+=revenue;t.creatorCash+=payout;t.issuedLocal+=points;
   local[i]+=points;localReserve[i]+=lr;reserve+=kr;unrestricted+=revenue-payout-ops-lr-kr;
   // Civic recognition only; zero cash reward or conversion.
   const lDemand=local[i]*p.localSpend, lSpent=d.rate===0?lDemand:Math.min(lDemand,localReserve[i]/p.localCost);
   const lc=d.rate===0?0:lSpent*p.localCost; local[i]-=lSpent;localReserve[i]-=lc;m.localCost+=lc;m.localSpent+=lSpent;t.spentLocal+=lSpent;
   const directDemand=d.rate===0?0:v*d.direct, convDemand=d.rate===0?0:Math.min(points*p.convert,local[i])/d.rate;
   const cap=kr/p.cost, direct=Math.min(directDemand,cap), conv=Math.min(convDemand,Math.max(0,cap-direct)), debit=conv*d.rate;
   local[i]-=debit;stock[i]+=direct+conv;m.directK+=direct;m.conversionK+=conv;m.unfilledK+=directDemand+convDemand-direct-conv;m.localConverted+=debit;
   t.directK+=direct;t.conversionK+=conv;t.convertedLocal+=debit;t.unfilledK+=directDemand+convDemand-direct-conv;
  });
  // Pooled KHC redemptions trace statistically proportional issuance provenance; not individual ledger data.
  const available=stock.reduce((a,b)=>a+b,0);m.khcSpent=available*p.khcSpend;m.khcCost=m.khcSpent*p.cost;reserve-=m.khcCost;
  ds.forEach((d,i)=>{
   const redeemed=stock[i]*p.khcSpend;stock[i]-=redeemed;
   ds.forEach((target,j)=>{const f=redeemed*target.spend/spendSum;flows[i][j]+=f;district[j].incomingK+=f;district[j].redeemedCost+=f*p.cost;});
  });
  unrestricted-=fixed;m.closingK=stock.reduce((a,b)=>a+b,0);m.khcReserve=reserve;m.localReserve=localReserve.reduce((a,b)=>a+b,0);m.unrestricted=unrestricted;m.cash=unrestricted+reserve+m.localReserve;m.localOutstanding=local.reduce((a,b)=>a+b,0);
  m.coverage=m.closingK?reserve/(m.closingK*p.cost):null;
  m.fundingGap=Math.max(0,-unrestricted);m.khcCheck=m.openingK+m.directK+m.conversionK-m.khcSpent-m.closingK;
  m.cashCheck=m.openingCash+m.revenue-m.creatorCash-m.ops-m.overhead-m.localCost-m.khcCost-m.cash;
  if(Math.abs(m.khcCheck)>1e-6||Math.abs(m.cashCheck)>1e-5||reserve+1e-6<m.closingK*p.cost||local.some(x=>x< -1e-6)||localReserve.some(x=>x< -1e-6))throw Error("Ledger failed");
  monthly.push(m);
 }
 district.forEach((d,i)=>{d.closingLocal=local[i];d.localReserve=localReserve[i];d.closingKOrigin=stock[i];if(Math.abs(d.issuedLocal-d.spentLocal-d.convertedLocal-d.closingLocal)>1e-6)throw Error("Local reconciliation failed")});
 const sum=k=>monthly.reduce((s,m)=>s+m[k],0), last=monthly.at(-1);
 const summary={N,active:N*p.active,initialCash,fixed,annualRevenue:sum("revenue"),annualCashPay:sum("creatorCash"),annualOps:sum("ops")+sum("overhead"),annualLocalCost:sum("localCost"),annualKCost:sum("khcCost"),annualKIssued:sum("directK")+sum("conversionK"),annualKSpent:sum("khcSpent"),annualLocalIssued:sum("localIssued"),annualLocalConverted:sum("localConverted"),annualLocalSpent:sum("localSpent"),annualUnfilled:sum("unfilledK"),annualProof:sum("proofRecords"),annualVerified:sum("verified"),closingK:last.closingK,closingLocal:last.localOutstanding,closingReserve:last.khcReserve,localReserve:last.localReserve,closingFree:last.unrestricted,closingCash:last.cash,maxGap:Math.max(...monthly.map(m=>m.fundingGap)),crossDistrict:flows.reduce((s,r,i)=>s+r.reduce((t,v,j)=>t+(i===j?0:v),0),0)};
 if(Math.abs(summary.annualKSpent-flows.flat().reduce((a,b)=>a+b,0))>1e-5)throw Error("Flow reconciliation failed");
 return {summary,monthly,district,flows};
}
if(typeof module!=="undefined")module.exports={D,scenarios,simulate};

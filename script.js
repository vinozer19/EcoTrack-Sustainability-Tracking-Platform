const STORAGE_KEY = "ecotrack-data-v1";
const defaultData = {
  inputs:{car:0,bike:0,publicTransport:0,electricity:0,lpg:0,flights:0,food:"mixed"},
  goals:{monthly:300,transport:25,energy:20},
  history:[],
  challenges:{}
};

let data = loadData();
let charts = {};

const factors = {
  car:0.192, bike:0.021, publicTransport:0.089, electricity:0.43, lpg:3.0, flights:90
};
const foodFactors = {high:110,mixed:70,low:45,vegan:30};

const challenges = [
  {id:"transit",emoji:"🚌",title:"Transit Day",text:"Replace one car trip with public transport, walking or cycling.",points:15},
  {id:"energy",emoji:"⚡",title:"Energy Saver",text:"Reduce electricity use by switching off idle appliances and lights.",points:20},
  {id:"food",emoji:"🥕",title:"Zero Waste Meal",text:"Plan one meal around leftovers or ingredients you already have.",points:15},
  {id:"trees",emoji:"🌳",title:"Plant for Tomorrow",text:"Plant or sponsor a native tree and support local biodiversity.",points:25},
  {id:"bike",emoji:"🚲",title:"Cycle More",text:"Use a bicycle for a short journey instead of a motor vehicle.",points:20},
  {id:"plastic",emoji:"♻️",title:"Refill Routine",text:"Use a reusable bottle or cup instead of a single-use alternative.",points:10},
  {id:"meatless",emoji:"🌱",title:"Plant-Powered Day",text:"Choose plant-based meals for one full day.",points:20},
  {id:"digital",emoji:"💻",title:"Low-Energy Hour",text:"Take one hour away from unnecessary screens and devices.",points:10}
];

function loadData(){
  try{return {...defaultData,...JSON.parse(localStorage.getItem(STORAGE_KEY))}}catch(e){return structuredClone(defaultData)}
}
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(data))}
function num(id){return Math.max(0,Number(document.getElementById(id)?.value||0))}
function calculate(){
  const i=data.inputs;
  const transport = i.car*factors.car + i.bike*factors.bike + i.publicTransport*factors.publicTransport + i.flights*factors.flights;
  const energy = i.electricity*factors.electricity + i.lpg*factors.lpg;
  const food = foodFactors[i.food] ?? 70;
  return {transport,energy,food,total:transport+energy+food};
}
function score(){
  const total=calculate().total;
  const target=data.goals.monthly||300;
  const footprintScore=Math.max(0,Math.min(70,70*(1-total/(target*1.7))));
  const points=challenges.filter(c=>data.challenges[c.id]).reduce((s,c)=>s+c.points,0);
  return Math.round(Math.max(0,Math.min(100,footprintScore+Math.min(30,points/3))));
}
function set(id,v){const el=document.getElementById(id);if(el)el.textContent=v}
function pct(v,max){return Math.max(0,Math.min(100,max? v/max*100:0))}
function currentMonth(){return new Date().toLocaleString("en",{month:"short",year:"numeric"})}

function render(){
  const c=calculate(), s=score();
  set("totalCo2",`${c.total.toFixed(1)} kg`);
  set("heroTotal",c.total.toFixed(1));
  set("transportCo2",`${c.transport.toFixed(1)} kg`);
  set("energyCo2",`${c.energy.toFixed(1)} kg`);
  set("foodCo2",`${c.food.toFixed(1)} kg`);
  set("targetLabel",`Target: ${data.goals.monthly} kg`);
  set("calcTotal",`${c.total.toFixed(1)} kg`);
  set("calcTarget",`${data.goals.monthly} kg`);
  set("calcStatus",c.total<=data.goals.monthly?"On target":"Above target");
  set("scoreValue",s);
  document.querySelector(".score-ring")?.style.setProperty("--score",`${s}%`);
  document.getElementById("scoreProgress").style.width=`${s}%`;
  set("scoreTitle",s>=80?"Climate champion":s>=60?"Strong momentum":s>=40?"Good start":"Getting started");
  set("scoreMessage",s>=80?"Excellent work. Your habits show consistent climate awareness.":s>=60?"You're building meaningful sustainable habits.":"Enter your activity and complete eco challenges to build your score.");
  document.getElementById("calcStatus").style.color=c.total<=data.goals.monthly?"var(--primary)":"var(--danger)";
  document.getElementById("monthlyTarget").value=data.goals.monthly;
  document.getElementById("transportTarget").value=data.goals.transport;
  document.getElementById("energyTarget").value=data.goals.energy;

  Object.entries(data.inputs).forEach(([k,v])=>{const el=document.getElementById(k);if(el)el.value=v});
  renderGoals(c); renderRecommendations(c); renderChallenges(); renderCharts(c);
}
function renderGoals(c){
  const monthlyPct=pct(c.total,data.goals.monthly);
  const transportReduction=c.transport>0?Math.min(100,Math.max(0,(1-c.transport/Math.max(c.transport,1))*100)):0;
  const energyReduction=c.energy>0?Math.min(100,Math.max(0,(1-c.energy/Math.max(c.energy,1))*100)):0;
  set("goalCurrent",`${c.total.toFixed(1)} kg`);
  set("goalMonthlyText",c.total<=data.goals.monthly?"Within target":"Above target — reduce your highest source");
  set("goalTransport",`${transportReduction.toFixed(0)}%`);
  set("goalEnergy",`${energyReduction.toFixed(0)}%`);
  set("goalTransportTarget",`${data.goals.transport}%`);
  set("goalEnergyTarget",`${data.goals.energy}%`);
  document.getElementById("goalMonthlyProgress").style.width=`${monthlyPct}%`;
  document.getElementById("goalTransportProgress").style.width=`${Math.min(100,pct(transportReduction,data.goals.transport))}%`;
  document.getElementById("goalEnergyProgress").style.width=`${Math.min(100,pct(energyReduction,data.goals.energy))}%`;
  const rows=[
    ["Monthly carbon",c.total,data.goals.monthly,"kg CO₂e"],
    ["Transport",c.transport,Math.max(1,c.transport*(1-data.goals.transport/100)),"kg CO₂e"],
    ["Energy",c.energy,Math.max(1,c.energy*(1-data.goals.energy/100)),"kg CO₂e"]
  ];
  document.getElementById("goalBars").innerHTML=rows.map(([name,current,target,unit])=>{
    const p=Math.min(100,current?target/current*100:0);
    return `<div class="goal-row"><span>${name}</span><div class="goal-track"><span style="width:${p}%"></span></div><b>${current.toFixed(0)} / ${target.toFixed(0)} ${unit==="kg CO₂e"?"kg":""}</b></div>`;
  }).join("");
}
function renderRecommendations(c){
  const items=[
    ["🚗","Transport","Reduce car travel and replace short trips with public transport, cycling or walking.",c.transport],
    ["⚡","Energy","Cut electricity use with efficient appliances, LEDs and better standby habits.",c.energy],
    ["🥗","Food","Choose more plant-based meals and reduce avoidable food waste.",c.food]
  ].sort((a,b)=>b[3]-a[3]);
  document.getElementById("recommendations").innerHTML=items.map(x=>`<div class="recommendation"><div class="rec-icon">${x[0]}</div><div><strong>${x[1]}</strong><p>${x[2]}</p></div></div>`).join("");
}
function renderChallenges(){
  document.getElementById("challengeGrid").innerHTML=challenges.map(c=>`
    <article class="challenge ${data.challenges[c.id]?"done":""}">
      <div class="emoji">${c.emoji}</div><h3>${c.title}</h3><p>${c.text}</p>
      <div class="challenge-meta"><span class="points">+${c.points} pts</span><button data-challenge="${c.id}">${data.challenges[c.id]?"Completed ✓":"Complete"}</button></div>
    </article>`).join("");
}
function chartDefaults(){
  return {responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:getComputedStyle(document.body).getPropertyValue("--muted"),usePointStyle:true,font:{size:11}}}},scales:{x:{grid:{display:false},ticks:{color:getComputedStyle(document.body).getPropertyValue("--muted")}},y:{grid:{color:getComputedStyle(document.body).getPropertyValue("--line")},ticks:{color:getComputedStyle(document.body).getPropertyValue("--muted")}}}};
}
function destroyCharts(){Object.values(charts).forEach(c=>c?.destroy());charts={}}
function renderCharts(c){
  if(typeof Chart==="undefined")return;
  destroyCharts();
  const cats=["Transport","Energy","Food"], vals=[c.transport,c.energy,c.food];
  const colors=["#188b55","#56b77d","#a6d88d"];
  const doughnut={responsive:true,maintainAspectRatio:false,plugins:{legend:{position:"bottom",labels:{color:getComputedStyle(document.body).getPropertyValue("--muted"),usePointStyle:true}}}};
  charts.category=new Chart(document.getElementById("categoryChart"),{type:"doughnut",data:{labels:cats,datasets:[{data:vals,backgroundColor:colors,borderWidth:0}]},options:doughnut});
  charts.analyticsCategory=new Chart(document.getElementById("analyticsCategory"),{type:"bar",data:{labels:cats,datasets:[{label:"kg CO₂e",data:vals,backgroundColor:colors,borderRadius:8}]},options:chartDefaults()});
  const history=[...(data.history||[])];
  if(!history.length) history.push({month:currentMonth(),total:c.total});
  charts.trend=new Chart(document.getElementById("trendChart"),{type:"line",data:{labels:history.map(x=>x.month),datasets:[{label:"CO₂e",data:history.map(x=>x.total),borderColor:"#188b55",backgroundColor:"rgba(24,139,85,.1)",fill:true,tension:.35,pointRadius:4}]},options:chartDefaults()});
  charts.analyticsTrend=new Chart(document.getElementById("analyticsTrend"),{type:"line",data:{labels:history.map(x=>x.month),datasets:[{label:"kg CO₂e",data:history.map(x=>x.total),borderColor:"#188b55",tension:.35,pointRadius:4}]},options:chartDefaults()});
}

function saveInputs(){
  data.inputs={car:num("car"),bike:num("bike"),publicTransport:num("publicTransport"),electricity:num("electricity"),lpg:num("lpg"),flights:num("flights"),food:document.getElementById("food").value};
  const c=calculate();
  const existing=data.history.find(x=>x.month===currentMonth());
  if(existing)existing.total=Number(c.total.toFixed(1)); else data.history.push({month:currentMonth(),total:Number(c.total.toFixed(1))});
  data.history=data.history.slice(-6); save(); render();
}

document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>showSection(btn.dataset.section)));
document.querySelectorAll("[data-go]").forEach(btn=>btn.addEventListener("click",()=>showSection(btn.dataset.go)));
function showSection(id){
  document.querySelectorAll(".section").forEach(s=>s.classList.remove("active-section"));
  document.getElementById(id).classList.add("active-section");
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.section===id));
  const titles={dashboard:["PERSONAL SUSTAINABILITY","Your climate dashboard"],calculator:["CARBON CALCULATOR","Estimate your monthly footprint"],analytics:["ANALYTICS","Carbon intelligence"],goals:["GOALS","Set measurable climate targets"],challenges:["ECO CHALLENGES","Turn intent into action"]};
  set("pageEyebrow",titles[id][0]);set("pageTitle",titles[id][1]);
}
document.getElementById("carbonForm").addEventListener("submit",e=>{e.preventDefault();saveInputs();showSection("dashboard")});
document.getElementById("resetCalc").addEventListener("click",()=>{data.inputs={...defaultData.inputs};save();render()});
document.getElementById("goalForm").addEventListener("submit",e=>{e.preventDefault();data.goals={monthly:Math.max(1,num("monthlyTarget")),transport:Math.min(100,num("transportTarget")),energy:Math.min(100,num("energyTarget"))};save();render()});
document.getElementById("challengeGrid").addEventListener("click",e=>{const id=e.target.dataset.challenge;if(!id)return;data.challenges[id]=!data.challenges[id];save();render()});
document.getElementById("themeToggle").addEventListener("click",()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==="dark"?"":"dark";localStorage.setItem("ecotrack-theme",document.documentElement.dataset.theme)});
if(localStorage.getItem("ecotrack-theme")==="dark")document.documentElement.dataset.theme="dark";
render();

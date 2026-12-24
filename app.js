const CATS={expense:["Courses","Logement","Électricité / Eau","Transport / Voiture","Santé","Enfants","Loisirs","Restaurants","Abonnements","Shopping","Vacances","Autres dépenses"],income:["Salaire","Allocations","Remboursements","Autres revenus"]};
const $=id=>document.getElementById(id), money=n=>Number(n||0).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
const today=()=>new Date().toISOString().slice(0,10), monthNow=()=>today().slice(0,7);
let data={transactions:[],globalBudget:0,categoryBudgets:{},goals:[]};
try{data={...data,...JSON.parse(localStorage.getItem("monBudgetData")||"{}")}}catch(e){}
$("month").value=monthNow();$("date").value=today();
function save(){localStorage.setItem("monBudgetData",JSON.stringify(data));render()}
function currentTx(){return data.transactions.filter(t=>t.date.slice(0,7)===$("month").value)}
function render(){
 const tx=currentTx(), inc=tx.filter(t=>t.kind==="income").reduce((s,t)=>s+t.amount,0),exp=tx.filter(t=>t.kind==="expense").reduce((s,t)=>s+t.amount,0),remain=data.globalBudget-exp;
 $("balance").textContent=money(inc-exp);$("income").textContent=money(inc);$("expenses").textContent=money(exp);
 $("budgetTotal").textContent=data.globalBudget?money(data.globalBudget):"À définir";$("budgetPercent").textContent=(data.globalBudget?Math.round(exp/data.globalBudget*100):0)+" %";
 $("progressBar").style.width=Math.min(100,data.globalBudget?exp/data.globalBudget*100:0)+"%";$("spentText").textContent="Dépensé : "+money(exp);$("remainingText").textContent="Reste : "+money(remain);
 const sums={};tx.filter(t=>t.kind==="expense").forEach(t=>sums[t.category]=(sums[t.category]||0)+t.amount);
 $("categorySummary").innerHTML=Object.keys(sums).length?Object.entries(sums).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="cat-row"><span>${esc(k)}</span><b>${money(v)}</b></div>`).join(""):'<p class="empty">Ajoute tes premières opérations pour voir la répartition.</p>';
 const recent=[...tx].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4);$("recent").innerHTML=recent.length?recent.map(opHTML).join(""):'<p class="empty">Aucune opération enregistrée.</p>';
 const filter=$("filter").value;const all=[...data.transactions].filter(t=>filter==="all"||t.kind===filter).sort((a,b)=>b.date.localeCompare(a.date));$("transactions").innerHTML=all.length?all.map(opHTML).join(""):'<p class="empty">Aucune opération pour le moment.</p>';
 $("globalBudget").value=data.globalBudget||"";
 $("categoryBudgets").innerHTML=CATS.expense.map(c=>`<div class="budget-item"><div class="row"><b>${esc(c)}</b><span>${money(sums[c]||0)} dépensés</span></div><input aria-label="Budget ${esc(c)}" type="number" min="0" step="0.01" placeholder="Plafond mensuel (€)" data-catbudget="${esc(c)}" value="${data.categoryBudgets[c]||""}"></div>`).join("");
 $("goals").innerHTML=data.goals.length?data.goals.map((g,i)=>`<div class="goal"><div class="row"><b>${esc(g.name)}</b><button class="delete" data-delgoal="${i}">✕</button></div><div class="row"><span>${money(g.saved)} épargnés</span><b>Objectif ${money(g.target)}</b></div><progress max="${g.target}" value="${Math.min(g.saved,g.target)}"></progress><small>${g.target?Math.min(100,Math.round(g.saved/g.target*100)):0}% atteint</small></div>`).join(""):'<p class="empty">Aucun objectif d’épargne.</p>';
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function opHTML(t){return `<div class="operation"><div class="op-icon">${t.kind==="income"?"↗":"↘"}</div><div class="op-main"><b>${esc(t.label)}</b><small>${esc(t.category)} · ${esc(t.person||"Commun")} · ${new Date(t.date+"T12:00:00").toLocaleDateString("fr-FR")}</small></div><b class="${t.kind==="income"?"positive":"negative"}">${t.kind==="income"?"+":"−"}${money(t.amount)}</b><button class="delete" data-delete="${t.id}" aria-label="Supprimer">✕</button></div>`}
function fillCats(){const k=$("kind").value;$("category").innerHTML=CATS[k].map(c=>`<option>${esc(c)}</option>`).join("")}
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
function showTab(tab){document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===tab));}
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>showTab(b.dataset.go));
document.querySelectorAll("[data-kind]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-kind]").forEach(x=>x.classList.toggle("selected",x===b));$("kind").value=b.dataset.kind;fillCats()});
$("transactionForm").onsubmit=e=>{e.preventDefault();data.transactions.push({id:Date.now(),label:$("label").value.trim(),amount:Number($("amount").value),kind:$("kind").value,category:$("category").value,person:$("person").value,note:$("note").value,date:$("date").value||today()});e.target.reset();$("date").value=today();$("kind").value="expense";document.querySelectorAll("[data-kind]").forEach(x=>x.classList.toggle("selected",x.dataset.kind==="expense"));fillCats();save();showTab("operations")};
document.addEventListener("click",e=>{const d=e.target.closest("[data-delete]");if(d&&confirm("Supprimer cette opération ?")){data.transactions=data.transactions.filter(t=>t.id!==Number(d.dataset.delete));save()}const g=e.target.closest("[data-delgoal]");if(g&&confirm("Supprimer cet objectif ?")){data.goals.splice(Number(g.dataset.delgoal),1);save()}});
$("month").onchange=render;$("filter").onchange=render;
$("saveGlobal").onclick=()=>{data.globalBudget=Number($("globalBudget").value)||0;save()};
$("categoryBudgets").addEventListener("change",e=>{if(e.target.dataset.catbudget){data.categoryBudgets[e.target.dataset.catbudget]=Number(e.target.value)||0;save()}});
$("goalForm").onsubmit=e=>{e.preventDefault();data.goals.push({name:$("goalName").value.trim(),target:Number($("goalTarget").value),saved:Number($("goalSaved").value)});e.target.reset();$("goalSaved").value=0;save()};
$("export").onclick=()=>{const rows=[["Date","Type","Intitulé","Catégorie","Personne","Montant","Note"],...data.transactions.map(t=>[t.date,t.kind,t.label,t.category,t.person,t.amount,t.note||""])];download("operations.csv","\ufeff"+rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(";")).join("\n"),"text/csv")};
$("backup").onclick=()=>download("mon-budget-sauvegarde.json",JSON.stringify(data,null,2),"application/json");
function download(name,content,type){const a=document.createElement("a"),u=URL.createObjectURL(new Blob([content],{type}));a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
$("restore").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());if(!Array.isArray(x.transactions)||!Array.isArray(x.goals))throw Error();data=x;save();alert("Sauvegarde restaurée.")}catch{alert("Fichier de sauvegarde invalide.")}e.target.value=""};
$("reset").onclick=()=>{if(confirm("Effacer définitivement toutes les données de cette application sur cet appareil ?")){data={transactions:[],globalBudget:0,categoryBudgets:{},goals:[]};save()}};
$("toolsBtn").onclick=()=>{document.querySelector(".tools").classList.toggle("shown");document.querySelector(".tools").scrollIntoView({behavior:"smooth"})};
fillCats();render();
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
/* Affichage progressif des ressources de l'accueil simplifie */
(()=>{'use strict';
const doc=document, root=doc.getElementById('chapter-list'), recent=doc.getElementById('recent-list');
if(!root)return;
const cfg=doc.body.dataset;
const chapters=JSON.parse(doc.getElementById('course-chapters').textContent);
const mk=(tag,cl,tx)=>{const n=doc.createElement(tag);if(cl)n.className=cl;if(tx!==undefined)n.textContent=tx;return n;};
const sets=[
{folder:cfg.cours, label:'Cours',icon:'📖'},
{folder:cfg.presentations,label:'Diaporama',icon:'🖥️'},
{folder:cfg.td,label:'TD',icon:'✍️'},
{folder:cfg.corriges,label:'Corrigé',icon:'✅'},
{folder:cfg.tp,label:'TP',icon:'💻'},
{folder:cfg.application,label:'Application',icon:'🧪'}
];
const validFile=(x)=>x&&x.type==='file'&&/\.(pdf|doc|docx|ppt|pptx|xls|xlsx|ods|odt|odp|csv|zip|r|py|tex|ipynb|rmd|qmd)$/i.test(x.name)&&x.name!=='index.html';
const fileURL=(x,folder)=>cfg.base+'/'+folder+'/'+encodeURIComponent(x.name);
const chapterNumber=(name,folder)=>{
 const stem=String(name).normalize('NFKC').replace(/\.[^.]+$/,'');
 if(folder==='tp'&&/^TP1_Calcul_differentiel$/i.test(stem))return 2;
 const find=re=>[...new Set([...stem.matchAll(re)].map(m=>Number(m[1])))];
 const direct=find(/(?:^|[^a-z0-9])(?:chapitre|chapter|chap|ch)[\s_.-]*0*(\d+)(?=$|[^a-z0-9])/gi);
 const ids=direct.length?direct:find(/(?:^|[^a-z0-9])(?:td|tp)[\s_.-]*0*(\d+)(?=$|[^a-z0-9])/gi);
 return ids.length===1&&ids[0]>=1&&ids[0]<=chapters.length?ids[0]:null;
};
const addLink=(parent,url,label)=>{const a=mk('a','',label);a.href=url;parent.append(a);return a;};
const panels=chapters.map((titre,i)=>{
const id=i+1,detail=mk('details','chapter'),summary=mk('summary',''),num=mk('span','chapter-number',String(id)),title=mk('span','chapter-text',titre);
summary.append(num,title);detail.append(summary);
const area=mk('div','chapter-detail'),note=mk('p','', 'Ressources du chapitre '+id),links=mk('div','chapter-links'),list=mk('div','chapter-files');
for(const set of sets)addLink(links,set.folder+'/',set.icon+' '+set.label);
addLink(links,cfg.application+'/#audios-applications','🎧 Audios');
area.append(note,links,list);detail.append(area);root.append(detail);
return {number:id,list};
});
const format=(date)=>{try{const dt=new Date(date);return Number.isNaN(dt.valueOf())?'':dt.toLocaleDateString('fr-FR');}catch{return ''}};
const readJSON=url=>fetch(url,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();});
const jobs=[
 readJSON('assets/documents-manifest.json').then(d=>({resources:sets.map(s=>({folder:s.folder,items:(Array.isArray(d)?d:[]).filter(x=>x.folder===s.folder&&validFile(x))}))})).catch(()=>({resources:[],failed:true})),
 readJSON(cfg.videosFolder+'/videos.json').then(d=>({video:Array.isArray(d.videos)?d.videos:[]})).catch(()=>({video:[]})),
 readJSON(cfg.application+'/audios.json').then(d=>({audio:Array.isArray(d.audios)?d.audios:[]})).catch(()=>({audio:[]}))
];
Promise.all(jobs).then(data=>{
const resources=data[0].resources,known=[];
for(const group of resources){
 for(const file of group.items){known.push({file,folder:group.folder});const n=chapterNumber(file.name,group.folder);if(n!==null){const line=mk('div','');addLink(line,fileURL(file,group.folder),'📄 '+file.name);panels[n-1].list.append(line);}}
}
const videoSet=data.find(x=>x.video)?.video||[];
for(const v of videoSet){
 const n=Number(v.chapitre);if(!Number.isInteger(n)||n<1||n>panels.length||!/^https:\/\//.test(v.url||''))continue;
 const line=mk('div','');const link=addLink(line,v.url,'▶ '+(v.titre||'Vidéo du chapitre '+n));link.target='_blank';link.rel='noopener noreferrer';panels[n-1].list.append(line);
}
for(const v of (data.find(x=>x.audio)?.audio||[])){
 const n=Number(v.chapitre);if(!Number.isInteger(n)||n<1||n>panels.length||!/^https:\/\//.test(v.url||''))continue;
 const line=mk('div','');const link=addLink(line,v.url,'🎧 '+(v.titre||'Audio du chapitre '+n));link.target='_blank';link.rel='noopener noreferrer';panels[n-1].list.append(line);
}
for(const panel of panels){if(!panel.list.children.length)panel.list.append(mk('p','small-status',data[0].failed?'Catalogue temporairement indisponible ; utilisez les liens de rubrique.':'Aucun fichier spécifique à ce chapitre pour le moment.'));}
const safeRecent=known.filter(x=>x.file.name.toLowerCase().endsWith('.pdf')).slice(0,3);
recent.replaceChildren();
if(!safeRecent.length){recent.append(mk('p','small-status','Consultez les rubriques Cours et TD pour accéder aux documents disponibles.'));return;}
for(const {file,folder} of safeRecent){
 const line=mk('div','resource-row'),icon=mk('span','icon','📕'),label=mk('span','file-label',file.name),a=mk('a','','Ouvrir');
 a.href=fileURL(file,folder);line.append(icon,label,a);recent.append(line);
}
}).catch(()=>{recent.textContent='Les ressources restent accessibles depuis les boutons principaux.';});
})();

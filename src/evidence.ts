type Mark={id?:string,type:string,time?:string,restricted?:boolean}
type Person={name:string,authorized:boolean,marks:Mark[]}

export function openEvidence(store:string,date:string,cutoff:string){
 if(document.querySelector('dialog.evidence'))return
 const controller=new AbortController()
 const dialog=document.createElement('dialog')
 dialog.className='evidence'
 dialog.setAttribute('aria-label','Marcaciones de '+store)
 const head=document.createElement('div')
 head.className='ev-head'
 const title=document.createElement('strong')
 title.textContent=store+' · '+date.split('-').reverse().join('/')
 const close=document.createElement('button')
 close.type='button'
 close.textContent='Cerrar'
 close.onclick=()=>dialog.close()
 head.append(title,close)
 const list=document.createElement('div')
 list.className='ev-list'
 list.setAttribute('aria-live','polite')
 list.textContent='Consultando marcaciones…'
 dialog.append(head,list)
 document.body.append(dialog)
 dialog.onclose=()=>{controller.abort();dialog.remove()}
 dialog.showModal()
 function enlarge(src:string,label:string){
  const view=document.createElement('dialog')
  view.className='ev-full'
  view.setAttribute('aria-label',label)
  const image=new Image()
  image.alt=label
  image.src=src
  const back=document.createElement('button')
  back.type='button'
  back.textContent='Volver'
  back.onclick=()=>view.close()
  view.append(image,back)
  dialog.append(view)
  view.onclose=()=>view.remove()
  view.showModal()
 }
 function card(person:Person){
  const block=document.createElement('section')
  const name=document.createElement('strong')
  name.textContent=person.name
  block.append(name)
  if(person.authorized){
   const note=document.createElement('small')
   note.textContent='Cobertura autorizada'
   block.append(note)
  }
  for(const type of ['INGRESO','SALIDA']){
   const mark=person.marks.find(m=>m.type===type)
   const col=document.createElement('div')
   const caption=document.createElement('small')
   caption.textContent=(type==='INGRESO'?'Ingreso':'Salida')+(mark?.time?' · '+mark.time:'')
   col.append(caption)
   const status=document.createElement('span')
   status.textContent=mark?.restricted?'Acceso restringido':mark?'Cargando foto…':'Sin marcación'
   col.append(status)
   if(mark?.id&&/^[1-9]\d{0,17}$/.test(mark.id)){
    const btn=document.createElement('button')
    btn.type='button'
    btn.className='ev-thumb'
    const img=new Image()
    img.alt=person.name+' · '+caption.textContent
    btn.setAttribute('aria-label','Ampliar '+img.alt)
    btn.onclick=()=>enlarge(img.src,img.alt)
    img.onload=()=>status.remove()
    img.onerror=()=>{btn.remove();status.textContent='Foto no disponible'}
    img.loading='lazy'
    img.src='/api/erp/mobile/coverage/photos/'+mark.id
    btn.append(img)
    col.append(btn)
   }
   block.append(col)
  }
  return block
 }
 const query=new URLSearchParams({evidenceStore:store,date,cutoff})
 fetch('/api/erp/mobile/coverage?'+query,{signal:controller.signal,cache:'no-store'})
 .then(async response=>{
  const data=await response.json().catch(()=>null)
  if(!dialog.open)return
  if(!response.ok||!Array.isArray(data?.people)){
   list.textContent=data?.error||([401,403].includes(response.status)?'Sesión vencida o sin permiso para ver fotos.':'No se pudieron consultar las marcaciones.')
   return
  }
  list.replaceChildren(...data.people.map(card))
  if(!data.people.length)list.textContent='Sin colaboradores para este corte.'
 }).catch(()=>{if(dialog.open)list.textContent='No se pudieron consultar las marcaciones.'})
}

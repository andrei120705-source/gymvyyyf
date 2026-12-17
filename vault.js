const vault = (() => {
  const keys = ['workout_diary_data','workout_diary_custom_programs']
  const name = 'atlant.vault.v1'
  const bytes = n => crypto.getRandomValues(new Uint8Array(n))
  const encode = data => {
    let str = ''
    for(let i=0;i<data.length;i+=16384) str += String.fromCharCode(...data.subarray(i,i+16384))
    return btoa(str)
  }
  const decode = str => Uint8Array.from(atob(str), c=>c.charCodeAt(0))
  const utf = new TextEncoder()
  let snapshot, key, salt, data, pending=0, queue=Promise.resolve()
  const check = () => {
    if(localStorage.getItem(name)!==snapshot) throw Error('Дневник изменён в другой вкладке. Перезагрузите страницу.')
  }
  async function save(){
    const iv=bytes(12)
    const result = await crypto.subtle.encrypt({name:'AES-GCM',iv},key,utf.encode(JSON.stringify(data)))
    const next=JSON.stringify({salt,iv:encode(iv),body:encode(new Uint8Array(result))})
    check()
    localStorage.setItem(name,next)
    snapshot=next
  }
  function setItem(k,v){
    if(!keys.includes(k)) return localStorage.setItem(k,v)
    check()
    if(!key) return localStorage.setItem(k,v)
    data[k]=v
    pending++
    queue=queue.then(save).catch(()=>alert('Не удалось сохранить дневник. Проверьте свободное место и другие вкладки. Сохраните копию в Excel.')).finally(()=>pending--)
    return queue
  }
  addEventListener('beforeunload',event=>{
    if(pending){event.preventDefault();event.returnValue=true}
  })
  function promptCode(start){
    const dialog=document.createElement('dialog')
    dialog.style.cssText='margin:auto;background:#13212a;color:white;border-radius:22px;padding:24px;width:min(92vw,390px)'
    dialog.innerHTML='<form style="display:grid;gap:14px"><strong>'+(start?'Открыть дневник':'Защитить дневник')+'</strong><input style="background:white;color:black;padding:12px;border-radius:10px" type="password" placeholder="Личный код от 8 символов" required minlength="8" autocomplete="'+(start?'current':'new')+'-password">'+(start?'':'<input style="background:white;color:black;padding:12px;border-radius:10px" type="password" required placeholder="Повторите код" autocomplete="new-password"><small>Код понадобится при каждом открытии на этом устройстве. Восстановить его нельзя. Экспорт Excel не шифруется.</small>')+'<span role="alert"></span><button style="background:#bef264;color:#142306;padding:12px;border-radius:12px">'+(start?'Открыть':'Включить защиту')+'</button></form>'
    document.body.append(dialog)
    if(start) dialog.oncancel=e=>e.preventDefault()
    else dialog.querySelector('form').insertAdjacentHTML('beforeend','<button type="button">Отмена</button>')
    if(!start) dialog.querySelector('[type=button]').onclick=()=>dialog.close()
    dialog.onclose=()=>dialog.remove()
    dialog.showModal()
    dialog.firstChild.onsubmit=async e=>{
      e.preventDefault()
      const [input,confirm]=dialog.querySelectorAll('input')
      const msg=dialog.querySelector('span')
      if(confirm && input.value!==confirm.value){msg.textContent='Коды не совпадают';return}
      if(!crypto.subtle){msg.textContent='Откройте через HTTPS или localhost';return}
      dialog.querySelector('button').disabled=true
      try{
        const box=start?JSON.parse(snapshot):null
        salt=box?box.salt:encode(bytes(16))
        const base=await crypto.subtle.importKey('raw',utf.encode(input.value),'PBKDF2',false,['deriveKey'])
        const candidate=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:decode(salt),iterations:600000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
        if(!dialog.open)return
        check()
        if(start){
          data=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(box.iv)},candidate,decode(box.body))))
          key=candidate
        }else{
          data=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))
          key=candidate
          await save()
          keys.forEach(k=>localStorage.removeItem(k))
        }
      }catch(err){
        key=null
        msg.textContent=start?'Неверный код или данные повреждены':'Не удалось включить защиту. Проверьте место и перезагрузите страницу.'
        dialog.querySelector('button').disabled=false
        return
      }
      dialog.close()
      if(start) start()
      else location.reload()
    }
  }
  return {
    boot(start){
      try{snapshot=localStorage.getItem(name)}catch{return start()}
      if(snapshot)promptCode(start)
      else start()
    },
    getItem:k=>key && keys.includes(k)?data[k]:localStorage.getItem(k),
    setItem,
    protected:()=>!!key,
    toggle:()=>key?queue.then(()=>location.reload()):promptCode()
  }
})()

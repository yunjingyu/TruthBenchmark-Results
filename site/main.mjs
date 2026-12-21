import {rankings} from './rank.mjs'
rankings(document.querySelector('#app'),async id=>{
 if(id!=='rankings'&&!/^[a-f0-9]{32}\/[a-f0-9]{40}$/.test(id))throw Error('Invalid reference')
 const res=await fetch(id==='rankings'?'index.json':'https://api.github.com/gists/'+id,{credentials:'omit',cache:'no-cache'})
 if(!res.ok)throw Error('GitHub HTTP '+res.status)
 return res.json()
})

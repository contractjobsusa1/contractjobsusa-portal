document.addEventListener('DOMContentLoaded',()=>{
  const form=document.querySelector('[data-job-search]');
  if(form){form.addEventListener('submit',event=>{
    event.preventDefault();
    const q=(form.querySelector('[name="q"]').value||'').trim();
    const location=(form.querySelector('[name="location"]').value||'').trim();
    const type=(form.querySelector('[name="type"]').value||'').trim();
    const params=new URLSearchParams();
    if(q)params.set('q',q);
    if(location)params.set('location',location);
    if(type)params.set('type',type);
    window.location.href='jobs.html'+(params.toString()?'?'+params.toString():'');
  });}
  const year=document.querySelector('[data-year]');if(year)year.textContent=new Date().getFullYear();
});

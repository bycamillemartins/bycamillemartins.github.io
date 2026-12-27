(()=>{'use strict';
const books={criatura:{title:'Criatura',url:'https://bycamillemartins.github.io/criatura/'},linger:{title:'Linger',url:'https://bycamillemartins.github.io/linger/'}};
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-farewell-share]');if(!b)return;
 const book=books[b.dataset.farewellShare];if(!book)return;
 const s=b.closest('.reader-farewell')?.querySelector('[role="status"]');
 try{if(typeof navigator.share==='function'){await navigator.share({title:book.title+' — Camille Martins de Almeida',url:book.url});return}
 if(navigator.clipboard){await navigator.clipboard.writeText(book.url);if(s)s.textContent='Link copiado.';return}}catch(err){if(err.name==='AbortError')return}
 if(s)s.textContent=book.url;
});
})();

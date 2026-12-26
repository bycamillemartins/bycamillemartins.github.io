# Padrão de leitura da biblioteca
As próximas obras devem usar o leitor compartilhado `literary-reader-v4.js` e `literary-reader-v4.css`, sem copiar o texto para JavaScript ou HTML público enquanto não estiver lançado. O leitor monta as páginas recebidas do mecanismo de acesso de cada obra. Mantém rolagem contínua, sumário, progresso, marcador, marca-texto por seleção ou toque, favoritos, anotações privadas, temas claro/sépia/escuro e preferências de tipografia.

- Para obras inéditas, armazenar páginas somente em `preview_book_pages`, protegida por RLS da autora, e seguir o exemplo de `linger-preview.js`.
- Para obras pagas, usar autorização no servidor por conta/código e liberação de lançamento, seguindo o modelo de Voronova. Pausar novas vendas não deve bloquear leitores de uma obra já lançada.
- Chamar `LiteraryReader.mount(root,{slug,title,rows,frontCount,label,store})` somente depois de confirmar autorização, integridade e contagem da edição; cada linha tem `page_number` e `body`. Não incluir manuscritos privados em fixtures, caches públicos, recursos estáticos ou metadados.
- As funções `store.get(k)` e `store.set(k,value)` devem separar cada obra e cada leitor (conta ou código). Para contas com sincronização consentida, adicionar as chaves de posição/caderno da nova obra a ReaderData; códigos de compra usam dados locais isolados por pedido.
- A obra Criatura mantém seu leitor existente. Nas próximas edições, respeitar palavras, ordem das páginas, capa e solicitação explícita de lançamento.

- Identidade por edição: o Voronova utiliza papel rosado como alternativa ao sépia, títulos em rosa/vinho e o bordado da própria capa nas páginas especiais, sem modificar o conteúdo nem as permissões. Os demais livros preservam seus temas.

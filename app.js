const WHATSAPP = '554432631918';
const CATS = {
  'todos': 'Todos os Cortes', 'quarto-dianteiro': 'Quarto Dianteiro', 'costela-barriga': 'Costela & Barriga',
  'quarto-traseiro': 'Quarto Traseiro', 'cortes-especiais': 'Especiais & Gourmet', 'cortes-suinos': 'Cortes Suínos',
  'aves-especiais': 'Aves', 'linguicas-artesanais': 'Linguiças Artesanais', 'temperos-acessorios': 'Temperos & Acessórios'
};
const REGIOES = {
  'quarto-dianteiro': 'Mais fibras e colágeno: excelentes para cozidos, caldos, carne de panela e moídos.',
  'costela-barriga': 'Forte marmoreio e gordura entremeada: campeões do churrasco e dos cozidos longos.',
  'quarto-traseiro': 'As "carnes de primeira": macias, ideais para bifes, grelhados e churrasco.',
  'cortes-especiais': 'Inspirados nas parrillas argentinas e americanas, com marmoreio superior.'
};
const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const $ = s => document.querySelector(s);
const porId = id => PRODUTOS.find(p => p.id === id);

let cat = 'todos', todos = false;
const pesos = {}; // id -> kg escolhido no card
let carrinho = JSON.parse(localStorage.getItem('ribeiro-carrinho') || '[]');

// ---------- catálogo ----------
$('#cats').innerHTML = Object.entries(CATS).map(([k, v]) => `<button data-cat="${k}">${v}</button>`).join('');
$('#cats').onclick = e => { if (e.target.dataset.cat) { cat = e.target.dataset.cat; todos = cat !== 'todos'; render(); } };
$('#ordem').onchange = render;
$('#verTodos').onclick = () => { todos = true; render(); };

const pesoPadrao = () => 1; // 1,0kg ou 1 un
function fmtQtd(p, q) { return p.kg ? q.toLocaleString('pt-BR', { minimumFractionDigits: 1 }) + 'kg' : q + ' un'; }

function render() {
  document.querySelectorAll('#cats button').forEach(b => b.classList.toggle('ativo', b.dataset.cat === cat));
  let lista = PRODUTOS.filter(p => cat === 'todos' || p.cat === cat);
  const o = $('#ordem').value;
  if (o === 'menor') lista.sort((a, b) => a.price - b.price);
  else if (o === 'maior') lista.sort((a, b) => b.price - a.price);
  else lista.sort((a, b) => b.featured - a.featured);
  const total = lista.length;
  if (!todos) lista = lista.slice(0, 8);
  $('#verTodos').hidden = todos || total <= 8;
  $('#verTodos').textContent = `Ver todos os ${total} cortes`;
  $('#grade').innerHTML = lista.map(p => {
    const q = pesos[p.id] ?? pesoPadrao(p);
    return `<article class="card">
      <div class="foto"><img src="${p.img}" alt="${p.name}" loading="lazy">${p.featured ? '<span class="selo">DESTAQUE DA CASA</span>' : ''}</div>
      <div class="corpo">
        <span class="tag">${CATS[p.cat]}${p.serves ? ' · ' + p.serves : ''}</span>
        <h3>${p.name}</h3>
        <p>${p.sub}</p>
        <div class="preco">${brl(p.price)} <small>${p.kg ? '/kg' : '/un'}</small></div>
        <div class="peso" data-id="${p.id}">
          <button data-d="-1" aria-label="Diminuir">−</button>
          <output>${fmtQtd(p, q)}</output>
          <button data-d="1" aria-label="Aumentar">+</button>
          <button class="add">Adicionar</button>
        </div>
      </div></article>`;
  }).join('');
}

$('#grade').onclick = e => {
  const box = e.target.closest('.peso'); if (!box) return;
  const p = porId(box.dataset.id);
  const passo = p.kg ? 0.1 : 1, min = p.kg ? 0.3 : 1;
  let q = pesos[p.id] ?? pesoPadrao(p);
  if (e.target.dataset.d) {
    q = Math.max(min, Math.round((q + passo * e.target.dataset.d) * 10) / 10);
    pesos[p.id] = q;
    box.querySelector('output').textContent = fmtQtd(p, q);
  } else if (e.target.classList.contains('add')) adicionar(p.id, q);
};

// ---------- carrinho ----------
function adicionar(id, q) {
  const p = porId(id); q = q ?? pesoPadrao(p);
  const item = carrinho.find(i => i.id === id);
  if (item) item.q = Math.round((item.q + q) * 10) / 10; else carrinho.push({ id, q });
  salvar(); abrir(true);
}
function salvar() {
  localStorage.setItem('ribeiro-carrinho', JSON.stringify(carrinho));
  $('#qtdCarrinho').textContent = carrinho.length;
  $('#itens').innerHTML = carrinho.length ? carrinho.map((i, n) => {
    const p = porId(i.id);
    return `<li><img src="${p.img}" alt=""><div><b>${p.name}</b><br>${fmtQtd(p, i.q)} · ${brl(p.price * i.q)}</div><button data-rm="${n}" aria-label="Remover">✕</button></li>`;
  }).join('') : '<p class="vazio">Seu pedido está vazio.</p>';
  $('#total').textContent = brl(carrinho.reduce((s, i) => s + porId(i.id).price * i.q, 0));
}
function abrir(v) { $('#carrinho').classList.toggle('aberto', v); $('#veu').classList.toggle('aberto', v); $('#carrinho').setAttribute('aria-hidden', !v); }
$('#abrirCarrinho').onclick = () => abrir(true);
$('#fecharCarrinho').onclick = $('#veu').onclick = () => abrir(false);
$('#itens').onclick = e => { if (e.target.dataset.rm) { carrinho.splice(+e.target.dataset.rm, 1); salvar(); } };
document.addEventListener('click', e => { const id = e.target.dataset?.add; if (id) adicionar(id); });

$('#enviar').onclick = () => {
  if (!carrinho.length) return alert('Adicione algum corte ao pedido.');
  const linhas = carrinho.map(i => { const p = porId(i.id); return `• ${fmtQtd(p, i.q)} - ${p.name} (${brl(p.price * i.q)})`; });
  const msg = [`Olá, Ribeiro! Gostaria de fazer um pedido${$('#nome').value ? ', sou ' + $('#nome').value : ''}:`, '', ...linhas, '',
    `Total estimado: ${$('#total').textContent}`, $('#obs').value ? `Obs.: ${$('#obs').value}` : ''].join('\n').trim();
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank');
};

// ---------- anatomia ----------
let regiao = 'quarto-traseiro';
$('#regioes').innerHTML = Object.keys(REGIOES).map((k, n) => `<button data-r="${k}">${n + 1}. ${CATS[k]}</button>`).join('');
$('#regioes').onclick = e => { if (e.target.dataset.r) { regiao = e.target.dataset.r; renderRegiao(); } };
$('#regiaoCortes').onclick = e => { const li = e.target.closest('li'); if (li) adicionar(li.dataset.add2); };
function renderRegiao() {
  document.querySelectorAll('#regioes button').forEach(b => b.classList.toggle('ativo', b.dataset.r === regiao));
  $('#regiaoTxt').textContent = REGIOES[regiao];
  $('#regiaoCortes').innerHTML = PRODUTOS.filter(p => p.cat === regiao)
    .map(p => `<li data-add2="${p.id}" title="Adicionar 1kg ao pedido"><span>${p.name}</span><b>${brl(p.price)} /kg</b></li>`).join('');
}

// ---------- churrascômetro ----------
function calcular() {
  const f = new FormData($('#calc'));
  const kg = (+f.get('h') * 0.4 + +f.get('m') * 0.3 + +f.get('c') * 0.15);
  $('#resultado').innerHTML = `Você vai precisar de aproximadamente <b>${kg.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg</b> de carne.<br>
    <small>Sugestão: ${(kg * .5).toFixed(1).replace('.', ',')}kg de picanha/fraldinha, ${(kg * .3).toFixed(1).replace('.', ',')}kg de costela ou cupim e ${(kg * .2).toFixed(1).replace('.', ',')}kg de linguiça.</small>`;
}
$('#calc').oninput = calcular;

// ---------- instagram ----------
$('#insta').innerHTML = Array.from({ length: 6 }, (_, i) =>
  `<a href="https://www.instagram.com/ribeirocarnes/" target="_blank" rel="noopener"><img src="img/instagram/post-${String(i + 1).padStart(2, '0')}.jpg" alt="Post do Instagram do Ribeiro Carnes" loading="lazy"></a>`).join('');

render(); renderRegiao(); calcular(); salvar();

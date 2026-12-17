
/* ------------------------------------------------------------- bootstrap -- */
function boot(){
  if(!S.token){ renderLogin(); return; }
  api('me').then(function(r){ S.user = r.user; renderShell(); })
    .catch(function(){ S.token=''; localStorage.removeItem('soa_token'); renderLogin(); });
}

function renderLogin(){
  $('app').innerHTML = ''
  + '<div class="login"><div class="login-card">'
  +   '<div class="brand"><div class="logo">SO</div><div>Sports Odds<small>painel administrativo</small></div></div>'
  +   '<div style="height:22px"></div>'
  +   '<div class="fld"><label>E-mail</label><input id="lg-email" type="email" placeholder="voce@empresa.com" autocomplete="username"></div>'
  +   '<div class="fld"><label>Senha</label><input id="lg-pass" type="password" placeholder="••••••••" autocomplete="current-password"></div>'
  +   '<button class="btn primary" id="lg-go" style="width:100%;justify-content:center;margin-top:6px">Entrar no painel</button>'
  +   '<div id="lg-msg" style="margin-top:14px;font-size:13px;color:#ffb3b3"></div>'
  +   '<div style="margin-top:20px;color:var(--mut);font-size:12px">Acesso restrito. Fale com o administrador para receber suas credenciais.</div>'
  + '</div></div>';
  $('lg-go').onclick = doLogin;
  $('lg-pass').onkeydown = function(e){ if(e.key==='Enter') doLogin(); };
}
function doLogin(){
  var email = $('lg-email').value.trim(), pass = $('lg-pass').value;
  if(!email || !pass){ $('lg-msg').textContent='Informe e-mail e senha.'; return; }
  $('lg-go').textContent = 'Entrando...';
  api('login',{method:'POST',body:{email:email,password:pass}})
    .then(function(r){ S.token=r.token; S.user=r.user; localStorage.setItem('soa_token',r.token); renderShell(); })
    .catch(function(e){ $('lg-go').textContent='Entrar no painel'; $('lg-msg').textContent = e.message==='invalid_credentials' ? 'E-mail ou senha inválidos.' : e.message; });
}

/* ----------------------------------------------------------------- shell -- */
var NAV = [
  ['dashboard','Dashboard','M3 13h8V3H3v10zm10 8h8V11h-8v10zM3 21h8v-6H3v6zM13 9h8V3h-8v6z'],
  ['games','Jogos','M4 6h16v12H4zM4 10h16'],
  ['plans','Planos','M3 7h18v10H3zM7 7V5h10v2'],
  ['customers','Clientes','M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0'],
  ['payments','Pagamentos','M2 7h20v10H2zM2 11h20'],
  ['ggr','GGR & Apostas','M4 19V5m0 14h16M8 15l3-4 3 2 4-6'],
  ['settings','Configurações','M12 15a3 3 0 100-6 3 3 0 000 6zM4 12h2m12 0h2M12 4v2m0 12v2']
];

function renderShell(){
  var nav = NAV.map(function(n){
    return '<button data-nav="'+n[0]+'" class="'+(S.view===n[0]?'on':'')+'">'
      + '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="'+n[2]+'"/></svg>'
      + '<span>'+n[1]+'</span></button>';
  }).join('');
  $('app').innerHTML = ''
  + '<div class="shell">'
  +  '<aside class="side" id="side">'
  +    '<div class="brand"><div class="logo">SO</div><div>Sports Odds<small>admin</small></div></div>'
  +    '<nav class="nav">'+nav+'</nav>'
  +    '<div class="side-foot">'+(S.user?esc(S.user.name)+'<br><span style="opacity:.6">'+esc(S.user.email)+'</span>':'')+'<br><br>'
  +      '<button class="btn sm ghost" data-action="logout">Sair</button></div>'
  +  '</aside>'
  +  '<main class="main" id="main"></main>'
  + '</div>';
  document.querySelectorAll('[data-nav]').forEach(function(b){
    b.onclick = function(){ S.view = b.getAttribute('data-nav'); renderShell(); };
  });
  var out = document.querySelector('[data-action="logout"]');
  if(out) out.onclick = function(){ api('logout',{method:'POST'}).catch(function(){}); S.token=''; localStorage.removeItem('soa_token'); renderLogin(); };
  route();
}

function route(){
  var main = $('main');
  main.innerHTML = '<div class="empty">carregando...</div>';
  if(S.view==='dashboard') viewDashboard(main);
  else if(S.view==='games') viewGames(main);
  else if(S.view==='plans') viewPlans(main);
  else if(S.view==='customers') viewCustomers(main);
  else if(S.view==='payments') viewPayments(main);
  else if(S.view==='ggr') viewGgr(main);
  else if(S.view==='settings') viewSettings(main);
}

function hdr(title, sub, right){
  return '<div class="top"><div><h1>'+title+'</h1><p>'+sub+'</p></div><div class="spacer"></div>'+(right||'')+'</div>';
}
function kpi(lbl,val,sub,icon){
  return '<div class="card kpi"><div class="lbl">'+lbl+'</div><div class="val mono">'+val+'</div>'
   + '<div class="sub">'+(sub||'')+'</div>'
   + '<div class="ic"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d8ff3e" stroke-width="2"><path d="'+(icon||'M4 19V5m0 14h16')+'"/></svg></div></div>';
}

/* ------------------------------------------------------------- dashboard -- */
function viewDashboard(main){
  api('dashboard').then(function(d){
    var g=d.games, rev=d.payments, sub=d.subscriptions, cu=d.customers, gg=d.ggr;
    var planos = (d.plans||[]).map(function(p,i){
      var pop = p.code==='mensal';
      var feats = (p.features||[]).map(function(f){ return '<li>'+esc(f)+'</li>'; }).join('');
      return '<div class="card plan '+(pop?'pop':'')+'">'+(pop?'<div class="badge-pop">MAIS VENDIDO</div>':'')
        + '<div class="lbl" style="color:var(--mut);font-size:12px;text-transform:uppercase;letter-spacing:.08em">'+esc(p.name)+'</div>'
        + '<div class="price">'+fmtBRL(p.price_cents)+' <small>/'+({weekly:'semana',monthly:'mês',annual:'ano'}[p.period]||p.period)+'</small></div>'
        + '<div style="color:var(--mut);font-size:12.5px">'+fmtNum(p.active_subs)+' assinantes · '+fmtNum(p.credits)+' créditos</div>'
        + '<ul>'+feats+'</ul>'
        + '<div style="margin-top:16px" class="row"><button class="btn sm" data-action="go-plans">Editar plano</button></div></div>';
    }).join('');

    main.innerHTML = ''
    + hdr('Visão geral','Tudo que importa agora, em uma tela.', '<span class="pill lime"><span class="dot"></span> API operacional</span>')
    + '<div class="grid g4">'
    +   kpi('Jogos ao vivo', fmtNum(g.live), fmtNum(g.upcoming)+' próximos · '+fmtNum(g.total)+' no total', 'M3 13h8V3H3v10zm10 8h8V11h-8v10zM3 21h8v-6H3v6zM13 9h8V3h-8v6z')
    +   kpi('Receita 30 dias', fmtBRL(rev.paid_30d), fmtNum(rev.paid_count)+' pagamentos confirmados', 'M2 7h20v10H2zM2 11h20')
    +   kpi('MRR', fmtBRL(sub.mrr), fmtNum(sub.active)+' assinaturas ativas', 'M4 19V5m0 14h16M8 15l3-4 3 2 4-6')
    +   kpi('GGR do mês', fmtBRL(gg.month), 'stake '+fmtBRL(gg.month_stake)+' · payout '+fmtBRL(gg.month_payout), 'M4 19V5m0 14h16M8 15l3-4 3 2 4-6')
    + '</div>'
    + '<div class="grid g4" style="margin-top:16px">'
    +   kpi('Créditos em circulação', fmtNum(cu.credits), fmtNum(cu.active)+' clientes ativos', 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0')
    +   kpi('Mercados abertos', fmtNum(d.markets.open), fmtNum(d.markets.total)+' mercados · '+fmtNum(d.selections.total)+' seleções', 'M4 6h16v12H4z')
    +   kpi('A receber', fmtBRL(rev.pending), fmtNum(rev.pending_count)+' cobranças pendentes', 'M2 7h20v10H2z')
    +   kpi('Apostas abertas', fmtNum(gg.open_bets), 'GGR hoje '+fmtBRL(gg.day), 'M4 19V5m0 14h16M8 15l3-4 3 2 4-6')
    + '</div>'
    + '<h3 class="sec">Planos <span>valores configuráveis</span></h3>'
    + '<div class="grid g3">'+planos+'</div>'
    + '<div class="grid g2" style="margin-top:22px">'
    +   '<div class="card"><div class="row"><strong>Receita (14 dias)</strong><div class="spacer"></div><span class="pill">'+fmtBRL(rev.paid_7d)+' em 7 dias</span></div>'
    +     bars(d.revenue_series,'cents','#1fd18b')
    +     '<div class="legend"><span><i style="background:#1fd18b"></i>pagamentos confirmados</span></div></div>'
    +   '<div class="card"><div class="row"><strong>GGR (14 dias)</strong><div class="spacer"></div><span class="pill lime">'+fmtBRL(gg.week)+' na semana</span></div>'
    +     bars(gg.series,'ggr','#d8ff3e')
    +     '<div class="legend"><span><i style="background:#d8ff3e"></i>stake − payout</span></div></div>'
    + '</div>'
    + '<h3 class="sec">Últimos pagamentos</h3>'
    + '<div class="card" style="padding:6px 6px 2px">'+payTable(d.recent_payments)+'</div>'
    + '<h3 class="sec">Jogos ao vivo agora</h3>'
    + '<div class="card" style="padding:6px 6px 2px"><div id="live-games" class="empty">carregando...</div></div>';

    document.querySelectorAll('[data-action="go-plans"]').forEach(function(b){ b.onclick=function(){ S.view='plans'; renderShell(); }; });
    api('games?status=live&limit=8').then(function(r){ $('live-games').outerHTML = gameTable(r.data); });
  }).catch(function(e){ main.innerHTML = '<div class="empty">Erro: '+esc(e.message)+'</div>'; });
}

function payTable(rows){
  if(!rows || !rows.length) return '<div class="empty">nenhum pagamento ainda</div>';
  var st = { paid:['open','pago'], pending:['pend','pendente'], failed:['live','falhou'], expired:['off','expirado'], refunded:['off','estornado'] };
  return '<table><thead><tr><th>Cliente</th><th>Plano</th><th>Valor</th><th>Status</th><th>Data</th></tr></thead><tbody>'
  + rows.map(function(p){
      var s = st[p.status]||['off',p.status];
      return '<tr><td>'+esc(p.customer||'—')+'<div style="color:var(--mut);font-size:12px">'+esc(p.email||'')+'</div></td>'
        + '<td>'+esc(p.plan||'—')+'</td><td class="mono">'+fmtBRL(p.amount_cents)+'</td>'
        + '<td><span class="tag '+s[0]+'">'+s[1]+'</span></td><td class="mono">'+dt(p.created_at)+'</td></tr>';
    }).join('') + '</tbody></table>';
}

function gameTable(rows){
  if(!rows || !rows.length) return '<div class="empty">nenhum jogo</div>';
  return '<table><thead><tr><th>Jogo</th><th>Esporte</th><th>Competição</th><th>Placar</th><th>Mercados</th><th>Início</th></tr></thead><tbody>'
  + rows.map(function(m){
      var live = m.status==='live';
      return '<tr><td><strong>'+esc(m.name)+'</strong><div style="color:var(--mut);font-size:12px">'+esc(m.period||'')+' '+esc(m.clock||'')+'</div></td>'
        + '<td>'+esc(m.sport_id)+'</td><td>'+esc(m.competition_name||'—')+'</td>'
        + '<td class="mono">'+(m.home_score==null?'—':m.home_score+' - '+m.away_score)+'</td>'
        + '<td class="mono">'+fmtNum(m.open_markets)+'/'+fmtNum(m.markets_count)+'</td>'
        + '<td>'+(live?'<span class="tag live">AO VIVO</span>':'<span class="mono" style="color:var(--mut)">'+dt(m.starts_at)+'</span>')+'</td></tr>';
    }).join('') + '</tbody></table>';
}

/* ------------------------------------------------------------------ games -- */
function viewGames(main){
  var f = S.gamesFilter || (S.gamesFilter = { status:'live', sport:'', q:'' });
  main.innerHTML = hdr('Jogos','Catálogo completo da API, ao vivo e futuro.',
      '<span class="pill lime" id="g-count">—</span>')
   + '<div class="card" style="margin-bottom:16px"><div class="chips" id="g-chips">'
   +  ['live|Ao vivo','scheduled|Próximos','finished|Encerrados|','all|Todos'].map(function(x){
        var p=x.split('|'); return '<button class="chip '+(f.status===p[0]?'on':'')+'" data-st="'+p[0]+'">'+p[1]+'</button>';
      }).join('')
   + '</div><div class="row" style="margin-top:14px">'
   +  '<div style="flex:1;min-width:220px"><input id="g-q" placeholder="Buscar time ou jogo..." value="'+esc(f.q)+'"></div>'
   +  '<div style="width:190px"><select id="g-sport"><option value="">Todos os esportes</option>'
   +  ['soccer|Futebol','basketball|Basquete','tennis|Tênis','hockey|Hóquei','baseball|Beisebol','american_football|Futebol americano','volleyball|Vôlei','mma|MMA','esports|eSports','handball|Handebol','futsal|Futsal','cricket|Críquete','rugby|Rúgbi','darts|Dardos','table_tennis|Tênis de mesa','boxing|Boxe','badminton|Badminton','snooker|Sinuca'].map(function(x){
        var p=x.split('|'); return '<option value="'+p[0]+'" '+(f.sport===p[0]?'selected':'')+'>'+p[1]+'</option>';
      }).join('')
   +  '</select></div></div></div><div class="card" style="padding:6px 6px 2px" id="g-list"><div class="empty">carregando...</div></div>';

  function load(){
    var q = 'games?limit=60&status='+encodeURIComponent(f.status)+'&sport='+encodeURIComponent(f.sport)+'&q='+encodeURIComponent(f.q);
    api(q).then(function(r){ $('g-list').innerHTML = gameTable(r.data); $('g-count').textContent = fmtNum(r.total)+' jogos'; });
  }
  document.querySelectorAll('[data-st]').forEach(function(b){
    b.onclick = function(){ f.status = b.getAttribute('data-st'); viewGames(main); };
  });
  $('g-sport').onchange = function(){ f.sport = this.value; load(); };
  $('g-q').oninput = function(){ f.q = this.value; clearTimeout(S._t); S._t = setTimeout(load, 350); };
  load();
}

/* ------------------------------------------------------------------ plans -- */
function viewPlans(main){
  api('plans').then(function(r){
    var cards = r.data.map(function(p){
      var feats = (p.features||[]).join('\n');
      return '<div class="card plan"><div class="row"><input data-pname="'+p.id+'" value="'+esc(p.name)+'" style="width:120px">'
        + '<div class="spacer"></div><button class="btn sm '+(p.is_active?'':'danger')+'" data-toggle="'+p.id+'" data-on="'+(p.is_active?1:0)+'">'
        + (p.is_active?'ativo':'inativo')+'</button></div>'
        + '<div class="fld" style="margin-top:12px"><label>Preço (R$)</label><input data-pprice="'+p.id+'" value="'+(p.price_cents/100).toFixed(2).replace('.',',')+'"></div>'
        + '<div class="fld"><label>Créditos incluídos</label><input data-pcred="'+p.id+'" value="'+p.credits+'"></div>'
        + '<div class="fld"><label>Benefícios (um por linha)</label><textarea data-pfeat="'+p.id+'" rows="4">'+esc(feats)+'</textarea></div>'
        + '<button class="btn primary" data-save="'+p.id+'" style="width:100%;justify-content:center">Salvar plano</button></div>';
    }).join('');
    main.innerHTML = hdr('Planos','Defina preço, créditos e benefícios de cada ciclo.',
        '<button class="btn primary" id="p-new">+ Novo plano</button>')
      + '<div class="grid g3">'+cards+'</div>'
      + '<div class="card" style="margin-top:18px"><strong>Cobrança</strong>'
      + '<p style="color:var(--mut);font-size:13px;margin:8px 0 0">Cada pagamento confirmado cria a assinatura com a vigência do plano (semana, mês ou ano) e credita os créditos no cliente automaticamente.</p></div>';

    document.querySelectorAll('[data-save]').forEach(function(b){
      b.onclick = function(){
        var id = b.getAttribute('data-save');
        var price = Number(document.querySelector('[data-pprice="'+id+'"]').value.replace(/[^0-9,.]/g,'').replace(',','.'))*100;
        var body = {
          id: id,
          name: document.querySelector('[data-pname="'+id+'"]').value,
          price_cents: Math.round(price),
          credits: Number(document.querySelector('[data-pcred="'+id+'"]').value.replace(/[^0-9]/g,''))||0,
          features: document.querySelector('[data-pfeat="'+id+'"]').value.split('\n').filter(Boolean)
        };
        api('plans',{method:'POST',body:body}).then(function(){ toast('Plano atualizado'); }).catch(function(e){ toast(e.message,true); });
      };
    });
    document.querySelectorAll('[data-toggle]').forEach(function(b){
      b.onclick = function(){
        api('plans',{method:'POST',body:{id:b.getAttribute('data-toggle'), is_active: b.getAttribute('data-on')!=='1'}})
          .then(function(){ viewPlans(main); }).catch(function(e){ toast(e.message,true); });
      };
    });
    $('p-new').onclick = function(){
      openModal('<h3 style="margin:0 0 14px">Novo plano</h3>'
        + '<div class="fld"><label>Nome</label><input id="np-name" placeholder="Trimestral"></div>'
        + '<div class="fld"><label>Ciclo</label><select id="np-period"><option value="weekly">Semanal</option><option value="monthly">Mensal</option><option value="annual">Anual</option></select></div>'
        + '<div class="fld"><label>Preço (R$)</label><input id="np-price" placeholder="497,00"></div>'
        + '<div class="fld"><label>Créditos</label><input id="np-cred" placeholder="500000"></div>'
        + '<div class="row"><button class="btn" data-close="1">Cancelar</button><div class="spacer"></div><button class="btn primary" id="np-save">Criar</button></div>');
      $('np-save').onclick = function(){
        var name = $('np-name').value.trim();
        var price = Math.round(Number($('np-price').value.replace(/[^0-9,.]/g,'').replace(',','.'))*100);
        if(!name || !price){ toast('Preencha nome e preço',true); return; }
        api('plans',{method:'POST',body:{ name:name, code:name.toLowerCase().replace(/[^a-z0-9]+/g,'-'), period:$('np-period').value, price_cents:price, credits:Number($('np-cred').value.replace(/[^0-9]/g,''))||0, features:[], is_active:true }})
          .then(function(){ closeModal(); viewPlans(main); toast('Plano criado'); }).catch(function(e){ toast(e.message,true); });
      };
    };
  }).catch(function(e){ main.innerHTML = '<div class="empty">Erro: '+esc(e.message)+'</div>'; });
}

/* -------------------------------------------------------------- customers -- */
function viewCustomers(main){
  api('customers').then(function(r){
    var rows = r.data.map(function(c){
      return '<tr><td><strong>'+esc(c.name)+'</strong><div style="color:var(--mut);font-size:12px">'+esc(c.email)+'</div></td>'
        + '<td>'+esc(c.phone||'—')+'</td>'
        + '<td><span class="tag '+(c.status==='active'?'open':'off')+'">'+esc(c.status)+'</span></td>'
        + '<td class="mono">'+fmtNum(c.credits)+'</td>'
        + '<td>'+esc(c.plan_name||'—')+'<div style="color:var(--mut);font-size:12px">'+(c.sub_ends_at?('até '+dt(c.sub_ends_at)):'')+'</div></td>'
        + '<td><button class="btn sm" data-credit="'+c.id+'" data-cname="'+esc(c.name)+'">créditos</button></td></tr>';
    }).join('');
    main.innerHTML = hdr('Clientes','Base, plano atual e saldo de créditos.',
        '<button class="btn primary" id="c-new">+ Novo cliente</button>')
      + '<div class="card" style="padding:6px 6px 2px"><table><thead><tr><th>Cliente</th><th>Telefone</th><th>Status</th><th>Créditos</th><th>Plano</th><th></th></tr></thead><tbody>'
      + (rows||'<tr><td colspan="6" class="empty">nenhum cliente</td></tr>') + '</tbody></table></div>';

    document.querySelectorAll('[data-credit]').forEach(function(b){
      b.onclick = function(){
        openModal('<h3 style="margin:0 0 6px">Ajustar créditos</h3><p style="color:var(--mut);margin:0 0 14px">'+esc(b.getAttribute('data-cname'))+'</p>'
          + '<div class="fld"><label>Quantidade (use negativo para debitar)</label><input id="cr-delta" placeholder="10000"></div>'
          + '<div class="fld"><label>Motivo</label><input id="cr-reason" value="ajuste manual"></div>'
          + '<div class="row"><button class="btn" data-close="1">Cancelar</button><div class="spacer"></div><button class="btn primary" id="cr-go">Aplicar</button></div>');
        $('cr-go').onclick = function(){
          api('credits',{method:'POST',body:{ customer_id:b.getAttribute('data-credit'), delta:Number($('cr-delta').value.replace(/[^0-9-]/g,'')), reason:$('cr-reason').value }})
            .then(function(r2){ closeModal(); toast('Saldo: '+fmtNum(r2.balance)); viewCustomers(main); })
            .catch(function(e){ toast(e.message,true); });
        };
      };
    });
    $('c-new').onclick = function(){
      openModal('<h3 style="margin:0 0 14px">Novo cliente</h3>'
        + '<div class="fld"><label>Nome</label><input id="nc-name"></div>'
        + '<div class="fld"><label>E-mail</label><input id="nc-email" type="email"></div>'
        + '<div class="fld"><label>Telefone</label><input id="nc-phone"></div>'
        + '<div class="fld"><label>Empresa</label><input id="nc-company"></div>'
        + '<div class="row"><button class="btn" data-close="1">Cancelar</button><div class="spacer"></div><button class="btn primary" id="nc-save">Criar</button></div>');
      $('nc-save').onclick = function(){
        api('customers',{method:'POST',body:{ name:$('nc-name').value, email:$('nc-email').value, phone:$('nc-phone').value, company:$('nc-company').value }})
          .then(function(){ closeModal(); viewCustomers(main); toast('Cliente criado'); }).catch(function(e){ toast(e.message,true); });
      };
    };
  }).catch(function(e){ main.innerHTML = '<div class="empty">Erro: '+esc(e.message)+'</div>'; });
}

/* --------------------------------------------------------------- payments -- */
function viewPayments(main){
  Promise.all([api('payments?limit=60'), api('customers'), api('plans')]).then(function(res){
    var rows = res[0].data.map(function(p){
      var st = { paid:['open','pago'], pending:['pend','pendente'], failed:['live','falhou'], expired:['off','expirado'], refunded:['off','estornado'] }[p.status]||['off',p.status];
      var act = p.status==='pending'
        ? '<button class="btn sm primary" data-confirm="'+p.id+'">confirmar</button> <button class="btn sm" data-pix="'+p.id+'">pix</button>'
        : '<button class="btn sm" data-pix="'+p.id+'">ver</button>';
      return '<tr><td><strong>'+esc(p.customer_name||'—')+'</strong><div style="color:var(--mut);font-size:12px">'+esc(p.customer_email||'')+'</div></td>'
        + '<td>'+esc(p.plan_name||'—')+'</td><td class="mono">'+fmtBRL(p.amount_cents)+'</td>'
        + '<td>'+esc(p.method)+'</td><td><span class="tag '+st[0]+'">'+st[1]+'</span></td>'
        + '<td class="mono">'+dt(p.created_at)+'</td><td>'+act+'</td></tr>';
    }).join('');
    var custOpts = res[1].data.map(function(c){ return '<option value="'+c.id+'">'+esc(c.name)+' · '+esc(c.email)+'</option>'; }).join('');
    var planOpts = res[2].data.filter(function(p){ return p.is_active; }).map(function(p){ return '<option value="'+p.id+'">'+esc(p.name)+' · '+fmtBRL(p.price_cents)+'</option>'; }).join('');

    main.innerHTML = hdr('Pagamentos','Cobranças Nexallpay, Pix e confirmação manual.',
        '<button class="btn primary" id="pay-new">+ Nova cobrança</button>')
      + '<div class="card" style="padding:6px 6px 2px"><table><thead><tr><th>Cliente</th><th>Plano</th><th>Valor</th><th>Método</th><th>Status</th><th>Criado</th><th></th></tr></thead><tbody>'
      + (rows||'<tr><td colspan="7" class="empty">nenhuma cobrança</td></tr>')+'</tbody></table></div>';

    document.querySelectorAll('[data-confirm]').forEach(function(b){
      b.onclick = function(){
        api('payments/'+b.getAttribute('data-confirm')+'/confirm',{method:'POST'})
          .then(function(r){ toast('Pagamento confirmado · '+fmtNum(r.credits_granted)+' créditos liberados'); viewPayments(main); })
          .catch(function(e){ toast(e.message,true); });
      };
    });
    document.querySelectorAll('[data-pix]').forEach(function(b){
      b.onclick = function(){
        api('payments/'+b.getAttribute('data-pix')).then(function(r){
          var p = r.payment;
          var code = p.qr_code || '';
          openModal('<h3 style="margin:0 0 10px">Cobrança '+fmtBRL(p.amount_cents)+'</h3>'
            + '<p style="color:var(--mut);margin:0 0 14px">'+esc(p.customer_name||'')+' · '+esc(p.plan_name||'')+' · <span class="tag '+(p.status==='paid'?'open':'pend')+'">'+esc(p.status)+'</span></p>'
            + (code ? '<div class="copy" id="pix-code">'+esc(code)+'</div><div class="row" style="margin-top:10px"><button class="btn sm" id="pix-copy">copiar código pix</button>'
                + '<a class="btn sm ghost" target="_blank" rel="noopener" href="https://api.qrserver.com/v1/create-qr-code/?size=240x240&data='+encodeURIComponent(code)+'">abrir QR</a></div>'
              : '<div class="empty">sem código pix registrado</div>')
            + '<div class="row" style="margin-top:18px"><button class="btn" data-close="1">Fechar</button><div class="spacer"></div>'
            + (p.status==='pending'?'<button class="btn primary" id="pix-confirm">marcar como pago</button>':'')+'</div>');
          if($('pix-copy')) $('pix-copy').onclick = function(){ navigator.clipboard.writeText(code); toast('Código copiado'); };
          if($('pix-confirm')) $('pix-confirm').onclick = function(){
            api('payments/'+p.id+'/confirm',{method:'POST'}).then(function(){ closeModal(); viewPayments(main); toast('Pagamento confirmado'); });
          };
        }).catch(function(e){ toast(e.message,true); });
      };
    });
    $('pay-new').onclick = function(){
      openModal('<h3 style="margin:0 0 14px">Nova cobrança</h3>'
        + '<div class="fld"><label>Cliente</label><select id="npay-cust">'+custOpts+'</select></div>'
        + '<div class="fld"><label>Plano</label><select id="npay-plan">'+planOpts+'</select></div>'
        + '<div class="fld"><label>Método</label><select id="npay-method"><option value="pix">Pix</option><option value="card">Cartão</option><option value="boleto">Boleto</option></select></div>'
        + '<div class="row"><button class="btn" data-close="1">Cancelar</button><div class="spacer"></div><button class="btn primary" id="npay-go">Gerar cobrança</button></div>');
      $('npay-go').onclick = function(){
        api('payments',{method:'POST',body:{ customer_id:$('npay-cust').value, plan_id:$('npay-plan').value, method:$('npay-method').value }})
          .then(function(r){
            closeModal(); viewPayments(main);
            toast('Cobrança criada'+(r.payment.checkout_url?' · checkout Nexallpay':' · pix copia e cola'));
          }).catch(function(e){ toast(e.message,true); });
      };
    };
  }).catch(function(e){ main.innerHTML = '<div class="empty">Erro: '+esc(e.message)+'</div>'; });
}

/* -------------------------------------------------------------------- ggr -- */
function viewGgr(main){
  Promise.all([api('dashboard'), api('bets?limit=40')]).then(function(res){
    var d = res[0], gg = d.ggr;
    var rows = res[1].data.map(function(b){
      var st = { won:['open','ganhou'], lost:['live','perdeu'], open:['pend','aberta'], refunded:['off','devolvida'] }[b.status]||['off',b.status];
      return '<tr><td>'+esc(b.asset||'—')+'</td><td class="mono">'+fmtBRL(b.stake_cents)+'</td>'
        + '<td class="mono">'+fmtBRL(b.payout_cents)+'</td>'
        + '<td class="mono '+(b.status==='lost'?'up':'')+'">'+fmtBRL(b.status==='won'?-(b.payout_cents-b.stake_cents):(b.status==='lost'?b.stake_cents:0))+'</td>'
        + '<td><span class="tag '+st[0]+'">'+st[1]+'</span></td><td class="mono">'+dt(b.settled_at||b.opened_at)+'</td></tr>';
    }).join('');
    main.innerHTML = hdr('GGR & Apostas','Stake, payout e margem da operação.',
        '<span class="pill lime">margem '+((gg.month_stake? (gg.month/gg.month_stake*100):0)).toFixed(1)+'%</span>')
      + '<div class="grid g4">'
      +  kpi('GGR hoje', fmtBRL(gg.day), 'stake '+fmtBRL(gg.day_stake), 'M4 19V5m0 14h16M8 15l3-4 3 2 4-6')
      +  kpi('GGR 7 dias', fmtBRL(gg.week), 'stake '+fmtBRL(gg.week_stake), 'M4 19V5m0 14h16M8 15l3-4 3 2 4-6')
      +  kpi('GGR 30 dias', fmtBRL(gg.month), 'payout '+fmtBRL(gg.month_payout), 'M4 19V5m0 14h16M8 15l3-4 3 2 4-6')
      +  kpi('Apostas abertas', fmtNum(gg.open_bets), 'aguardando liquidação', 'M12 12a4 4 0 100-8 4 4 0 000 8z')
      + '</div>'
      + '<div class="card" style="margin-top:18px"><div class="row"><strong>GGR diário (14 dias)</strong></div>'+bars(gg.series,'ggr','#d8ff3e')
      + '<div class="legend"><span><i style="background:#d8ff3e"></i>stake − payout</span></div></div>'
      + '<h3 class="sec">Últimas apostas</h3>'
      + '<div class="card" style="padding:6px 6px 2px"><table><thead><tr><th>Ativo</th><th>Stake</th><th>Payout</th><th>Resultado</th><th>Status</th><th>Data</th></tr></thead><tbody>'
      + (rows||'<tr><td colspan="6" class="empty">sem apostas</td></tr>')+'</tbody></table></div>';
  }).catch(function(e){ main.innerHTML = '<div class="empty">Erro: '+esc(e.message)+'</div>'; });
}

/* --------------------------------------------------------------- settings -- */
function viewSettings(main){
  api('settings').then(function(r){
    var s = r.data || {};
    var brand = s.brand||{}, nex = s.nexallpay||{}, bil = s.billing||{};
    main.innerHTML = hdr('Configurações','Marca, Pix e integração Nexallpay.','')
      + '<div class="grid g2">'
      + '<div class="card"><strong>Marca</strong>'
      +   '<div class="fld" style="margin-top:12px"><label>Nome</label><input id="st-name" value="'+esc(brand.name||'')+'"></div>'
      +   '<div class="fld"><label>Empresa</label><input id="st-company" value="'+esc(brand.company||'')+'"></div>'
      +   '<div class="fld"><label>E-mail de suporte</label><input id="st-support" value="'+esc(brand.support||'')+'"></div>'
      +   '<div class="fld"><label>Chave Pix (para cobrança manual)</label><input id="st-pix" value="'+esc(brand.pix_key||'')+'"></div>'
      +   '<button class="btn primary" id="st-save-brand">Salvar marca</button></div>'
      + '<div class="card"><strong>Nexallpay</strong>'
      +   '<p style="color:var(--mut);font-size:13px;margin:6px 0 12px">Com base URL e chave configuradas, as cobranças são criadas na Nexallpay; sem chave, o painel gera um Pix copia e cola com a sua chave.</p>'
      +   '<div class="fld"><label>Base URL</label><input id="st-nex-url" value="'+esc(nex.base_url||'')+'"></div>'
      +   '<div class="fld"><label>Public key</label><input id="st-nex-key" value="'+esc(nex.public_key||'')+'"></div>'
      +   '<div class="fld"><label>Webhook secret</label><input id="st-nex-hook" value="'+esc(nex.webhook_secret||'')+'"></div>'
      +   '<div class="fld"><label>Habilitado</label><select id="st-nex-on"><option value="1" '+(nex.enabled?'selected':'')+'>Sim</option><option value="0" '+(nex.enabled?'':'selected')+'>Não</option></select></div>'
      +   '<button class="btn primary" id="st-save-nex">Salvar Nexallpay</button>'
      +   '<div class="copy" style="margin-top:14px">webhook: /functions/v1/admin/webhook/nexallpay</div></div>'
      + '</div>'
      + '<div class="card" style="margin-top:16px"><strong>Cobrança</strong>'
      +   '<div class="row" style="margin-top:12px">'
      +   '<div class="fld" style="flex:1"><label>Trial (dias)</label><input id="st-trial" value="'+esc(bil.trial_days==null?7:bil.trial_days)+'"></div>'
      +   '<div class="fld" style="flex:1"><label>Carência (dias)</label><input id="st-grace" value="'+esc(bil.grace_days==null?3:bil.grace_days)+'"></div>'
      +   '<div class="fld" style="flex:1"><label>Renovação automática</label><select id="st-auto"><option value="1" '+(bil.auto_renew!==false?'selected':'')+'>Sim</option><option value="0" '+(bil.auto_renew===false?'selected':'')+'>Não</option></select></div>'
      +   '</div><button class="btn primary" id="st-save-bil">Salvar cobrança</button></div>'
      + '<h3 class="sec">Segurança</h3>'
      + '<div class="card"><div class="row" style="align-items:flex-end"><div class="fld" style="flex:1"><label>Senha atual</label><input id="pw-cur" type="password"></div>'
      + '<div class="fld" style="flex:1"><label>Nova senha</label><input id="pw-new" type="password"></div>'
      + '<button class="btn primary" id="pw-go">Trocar senha</button></div></div>';

    $('st-save-brand').onclick = function(){
      api('settings',{method:'POST',body:{ key:'brand', value:{ name:$('st-name').value, company:$('st-company').value, support:$('st-support').value, pix_key:$('st-pix').value, currency:'BRL' }}})
        .then(function(){ toast('Marca salva'); }).catch(function(e){ toast(e.message,true); });
    };
    $('st-save-nex').onclick = function(){
      api('settings',{method:'POST',body:{ key:'nexallpay', value:{ enabled:$('st-nex-on').value==='1', base_url:$('st-nex-url').value, public_key:$('st-nex-key').value, webhook_secret:$('st-nex-hook').value }}})
        .then(function(){ toast('Nexallpay salvo'); }).catch(function(e){ toast(e.message,true); });
    };
    $('st-save-bil').onclick = function(){
      api('settings',{method:'POST',body:{ key:'billing', value:{ trial_days:Number($('st-trial').value)||0, grace_days:Number($('st-grace').value)||0, auto_renew:$('st-auto').value==='1' }}})
        .then(function(){ toast('Cobrança salva'); }).catch(function(e){ toast(e.message,true); });
    };
    $('pw-go').onclick = function(){
      api('password',{method:'POST',body:{ current:$('pw-cur').value, next:$('pw-new').value }})
        .then(function(){ toast('Senha alterada'); $('pw-cur').value=''; $('pw-new').value=''; })
        .catch(function(e){ toast(e.message==='invalid_credentials'?'Senha atual incorreta':e.message,true); });
    };
  }).catch(function(e){ main.innerHTML = '<div class="empty">Erro: '+esc(e.message)+'</div>'; });
}

/* ------------------------------------------------------------------ modal -- */
function openModal(html){
  $('modal').innerHTML = '<div class="modal" id="modal-bg"><div class="box">'+html+'</div></div>';
  $('modal-bg').onclick = function(e){ if(e.target.id==='modal-bg') closeModal(); };
  document.querySelectorAll('[data-close]').forEach(function(b){ b.onclick = closeModal; });
}
function closeModal(){ $('modal').innerHTML=''; }

boot();

// Server-authoritative account mapping. Never accept an account or character ID from the browser.
export function advance(G, payload, account, action, data, newId) {
  if (!payload || typeof payload !== 'object' || !payload.state || !payload.accounts) throw Error('저장 데이터 구조 오류');
  if (!/^[0-9a-f-]{36}$/i.test(account)) throw Error('인증 계정 오류');
  const id = Object.hasOwn(payload.accounts, account) ? payload.accounts[account] : null;
  if (id && !Object.hasOwn(payload.state.players, id)) throw Error('캐릭터 연결 오류: 관리자에게 문의하세요.');
  if (action === 'view') {const c=id?payload.state.players[id]:null;const now=Date.now(),changed=!!c&&now-(c.lastSeen||0)>120000;if(changed)c.lastSeen=now;return {view:G.view(payload.state,id), changed};}
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('잘못된 행동 데이터');
  if (action === 'create') {
    if (id) throw Error('이미 계정에 캐릭터가 있습니다.');
    G.allocation24(data);
    const c = newId();
    G.act(payload.state,c,'create',data); payload.state.players[c].prologueDone=false; payload.accounts[account]=c;
    return {view:G.view(payload.state,c),changed:true};
  }
  if (!id) throw Error('캐릭터를 먼저 생성하세요.');
  if (action === 'prologueComplete') {payload.state.players[id].prologueDone=true;return {view:G.view(payload.state,id),changed:true};}
  if (payload.state.players[id].prologueDone===false && action!=='delete') throw Error('프롤로그를 먼저 완료하세요.');
  if (['buy','store'].includes(action) && data.n!==undefined && (!Number.isSafeInteger(Number(data.n))||Number(data.n)<1||Number(data.n)>10000)) throw Error('수량이 올바르지 않습니다.');
  G.act(payload.state,id,action,data);
  if(payload.state.players[id])payload.state.players[id].lastSeen=Date.now();
  if (action === 'delete') delete payload.accounts[account];
  return {view:G.view(payload.state,action==='delete'?null:id),changed:true};
}

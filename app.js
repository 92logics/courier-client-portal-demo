
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastT;
function toast(msg){ let t = $('#toast'); if(!t){ t = document.createElement('div'); t.id='toast'; t.className='toast'; t.setAttribute('role','status'); document.body.appendChild(t);} t.textContent = msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>{t.hidden=true;}, 3500); }
function initTabs(){
  const tabs = $$('[role=tab]');
  function show(tab, focus){
    tabs.forEach(t => { const on = t === tab; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; });
    if (focus) tab.focus();
    if (history.replaceState) history.replaceState(null, '', '#' + tab.getAttribute('aria-controls'));
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', e => {
      let j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') j = 0;
      if (e.key === 'End') j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); show(tabs[j], true); }
    });
  });
  const h = location.hash.slice(1);
  const start = tabs.find(t => t.getAttribute('aria-controls') === h) || tabs[0];
  if (start) show(start);
}
document.addEventListener('DOMContentLoaded', initTabs);


const jobs = [
  {id:'J-1042', to:'45 King Street', svc:'Same day', status:2, eta:'11:40', window:'11:00–12:00', notes:'Leave with reception. Fragile glassware.', courier:'Courier 7'},
  {id:'J-1041', to:'8 Mill Lane', svc:'Rush (90 min)', status:3, eta:'Delivered 10:12', window:'before 10:30', notes:'Signature required.', courier:'Courier 3'},
  {id:'J-1040', to:'210 Lakeview Drive', svc:'Same day', status:1, eta:'13:15', window:'13:00–15:00', notes:'Call on arrival; loading bay at the back.', courier:'Courier 5'},
  {id:'J-1039', to:'3 Orchard Close', svc:'Next day', status:0, eta:'Tomorrow 09:30', window:'09:00–12:00', notes:'', courier:'Not assigned'},
];
const STEPS = ['Booked', 'Picked up', 'Out for delivery', 'Delivered'];
let sel = 0;
const badge = s => '<span class="badge ' + (s===3?'b-ok':s===0?'b-muted':'b-info') + '">' + STEPS[s] + '</span>';
function renderBooks(){
  $('#bookRows').innerHTML = jobs.map(j => '<tr><td>' + j.id + '</td><td>' + esc(j.to) + '</td><td>' + esc(j.svc) + '</td><td>' + badge(j.status) + '</td></tr>').join('');
}
function renderJobs(){
  $('#jobList').innerHTML = jobs.map((j,i) => '<li><button type="button" class="pick" data-job="' + i + '" aria-current="' + (i===sel) + '"><strong>' + j.id + '</strong> → ' + esc(j.to) + '<br>' + badge(j.status) + ' <span class="small muted">' + esc(j.svc) + '</span></button></li>').join('');
  const j = jobs[sel];
  $('#jobTitle').textContent = 'Tracking ' + j.id + ' → ' + j.to;
  const times = ['09:05', '10:20', '11:02', '—'];
  $('#timeline').innerHTML = STEPS.map((s,k) => '<li class="' + (k < j.status ? 'done' : k === j.status ? 'now' : '') + '"><strong>' + s + '</strong>' + (k <= j.status ? ' <span class="small muted">' + (k===j.status && j.status<3 ? '(current)' : times[k]) + '</span>' : '') + (k===3 && j.status===3 ? ' <span class="small muted">' + esc(j.eta) + '</span>' : '') + '</li>').join('');
  let txt;
  if (j.status === 3) txt = 'Delivered within the requested window (' + esc(j.window) + '). No follow-up needed.';
  else if (j.status === 0) txt = 'Not yet collected. Expected delivery ' + esc(j.eta) + ', window ' + esc(j.window) + '.';
  else txt = 'On track for <strong>' + esc(j.eta) + '</strong>, inside the requested window ' + esc(j.window) + '. ' + esc(j.courier) + ' is handling this job.';
  const tips = [];
  if (/reception/i.test(j.notes)) tips.push('Hand-over at reception is requested.');
  if (/fragile/i.test(j.notes)) tips.push('Fragile items: careful handling.');
  if (/signature/i.test(j.notes)) tips.push('A signature is required.');
  if (/call/i.test(j.notes)) tips.push('Call the recipient on arrival.');
  if (/bay|back/i.test(j.notes)) tips.push('Use the rear loading bay.');
  $('#aiEta').innerHTML = '<p>' + txt + '</p>' + (tips.length ? '<p><strong>Notes picked out:</strong></p><ul>' + tips.map(t => '<li>' + t + '</li>').join('') + '</ul>' : '<p class="muted">No special instructions.</p>');
}
document.addEventListener('DOMContentLoaded', () => {
  renderBooks(); renderJobs();
  $('#jobList').addEventListener('click', e => { const b = e.target.closest('[data-job]'); if(!b) return; sel = +b.dataset.job; renderJobs(); $('[data-job="' + sel + '"]').focus(); });
  $('#aiParse').addEventListener('click', () => {
    const t = $('#notes').value;
    const addr = t.match(/\b\d+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s+(?:Street|St|Road|Rd|Lane|Avenue|Ave|Drive|Close)\b/);
    const win = t.match(/before\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?|after\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?|\d{1,2}(?::\d{2})?\s*(?:am|pm)\s*[–-]\s*\d{1,2}(?::\d{2})?\s*(?:am|pm)/i);
    if (addr) $('#drop').value = addr[0];
    const found = [];
    if (addr) found.push('address "' + addr[0] + '"');
    if (win) found.push('time window "' + win[0] + '"');
    ['reception','fragile','signature','call'].forEach(k => { if (new RegExp(k, 'i').test(t)) found.push('instruction "' + k + '"'); });
    $('#bookMsg').textContent = found.length ? 'AI (simulated) found: ' + found.join(', ') + '. Please confirm before booking.' : 'Type a note with an address and time window first, e.g. the placeholder text.';
  });
  $('#bookForm').addEventListener('submit', e => {
    e.preventDefault();
    const to = $('#drop').value.trim(); if (!to) { $('#bookMsg').textContent = 'Please enter a delivery address.'; $('#drop').focus(); return; }
    const id = 'J-' + (1043 + jobs.filter(j => j.booked).length);
    jobs.unshift({id, to, svc: $('#svc').value, status:0, eta:'To be confirmed', window: 'from ' + $('#ready').value, notes: $('#notes').value, courier:'Not assigned', booked:true});
    sel = 0; renderBooks(); renderJobs();
    $('#bookMsg').textContent = 'Delivery ' + id + ' booked (example data). See it under Live status.'; toast('Delivery ' + id + ' booked');
  });
});

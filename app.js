// Helper
const $ = (id) => document.getElementById(id);
function currency(n){
  if(n===null || n===undefined || isNaN(n)) return '$—';
  return n.toLocaleString('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0});
}

function suggestIssues(){
  const make = $('#make').value.trim().toLowerCase();
  const model = $('#model').value.trim().toLowerCase();
  const year = parseInt($('#year').value, 10);

  let hits = [];
  if (window.ISSUES_DB){
    const key = `${make}|${model}`;
    if (window.ISSUES_DB[key]) hits = hits.concat(window.ISSUES_DB[key]);
    if (window.ISSUES_DB[make]) hits = hits.concat(window.ISSUES_DB[make]);
    if (year){
      const age = (new Date()).getFullYear() - year;
      if (age > 10) hits.push('Aging rubber components (hoses, bushings)');
    }
  }
  hits = [...new Set(hits)];
  if (!hits.length){
    alert('No model-specific items found. Add your own in "Other Issues".');
    return;
  }
  const other = $('#otherIssues');
  const prefix = other.value.trim() ? '\n' : '';
  other.value = other.value + prefix + hits.map(h => `• ${h}`).join('\n');
}

function calcValues(){
  const year = parseInt($('#year').value || '0', 10);
  const mileage = parseInt($('#mileage').value || '0', 10);
  const condition = $('#condition').value;
  const recon = parseFloat($('#recon').value || '0');
  const other = parseFloat($('#otherCosts').value || '0');
  const profit = parseFloat($('#profit').value || '0');

  const age = (new Date()).getFullYear() - year;
  let base;
  if (age <= 3) base = 35000;
  else if (age <= 7) base = 22000;
  else if (age <= 11) base = 14000;
  else if (age <= 15) base = 9000;
  else base = 6500;

  let mAdj = 0;
  if (mileage > 60000){
    mAdj = -300 * Math.floor((mileage - 60000)/10000);
  } else {
    mAdj = 200 * Math.floor((60000 - mileage)/10000);
  }
  mAdj = Math.max(-3000, Math.min(3000, mAdj));

  let cMul = 1.0;
  if (condition === 'Excellent') cMul = 1.08;
  else if (condition === 'Good') cMul = 1.00;
  else if (condition === 'Fair') cMul = 0.92;
  else if (condition === 'Poor') cMul = 0.85;

  let retail = Math.max(1500, Math.round((base + mAdj) * cMul));
  const wholesale = Math.max(500, retail - Math.round(recon + other + profit + 500));
  const gross = Math.max(0, retail - (wholesale + recon + other));

  $('#retail').textContent = currency(retail);
  $('#wholesale').textContent = currency(wholesale);
  $('#gross').textContent = currency(gross);
  return {retail, wholesale, gross};
}

function gatherForm(){
  const issuesChecked = [...document.querySelectorAll('.ci:checked')].map(i => i.value);
  return {
    vin: $('#vin').value.trim(),
    year: $('#year').value.trim(),
    make: $('#make').value.trim(),
    model: $('#model').value.trim(),
    trim: $('#trim').value.trim(),
    mileage: $('#mileage').value.trim(),
    trans: $('#trans').value,
    drivetrain: $('#drivetrain').value,
    notes: $('#notes').value.trim(),
    issuesChecked,
    otherIssues: $('#otherIssues').value.trim(),
    condition: $('#condition').value,
    recon: $('#recon').value.trim(),
    otherCosts: $('#otherCosts').value.trim(),
    profit: $('#profit').value.trim(),
  };
}

function fillPrint(){
  const vals = calcValues();
  const d = gatherForm();
  const area = document.querySelector('#printArea');
  const today = new Date().toLocaleString();
  area.innerHTML = `
    <div class="print-header">
      <div>
        <h2>Appraisal Report</h2>
        <small class="muted">${today}</small>
      </div>
      <div>
        <strong>OpenSource Autos</strong><br/>
        4801 Lamar Ave, Mission, KS 66202<br/>
        <small class="muted">Internal Use</small>
      </div>
    </div>
    <div class="print-grid">
      <div class="print-section">
        <h3>Vehicle</h3>
        <div>VIN: <strong>${d.vin || '-'}</strong></div>
        <div>Year/Make/Model: <strong>${d.year || '-'} ${d.make || ''} ${d.model || ''}</strong></div>
        <div>Trim: <strong>${d.trim || '-'}</strong></div>
        <div>Mileage: <strong>${d.mileage || '-'}</strong></div>
        <div>Trans/Drivetrain: <strong>${d.trans || '-'} / ${d.drivetrain || '-'}</strong></div>
      </div>
      <div class="print-section">
        <h3>Condition & Costs</h3>
        <div>Condition: <strong>${d.condition}</strong></div>
        <div>Recon: <strong>${currency(parseFloat(d.recon||'0'))}</strong></div>
        <div>Transport/Other: <strong>${currency(parseFloat(d.otherCosts||'0'))}</strong></div>
        <div>Target Profit: <strong>${currency(parseFloat(d.profit||'0'))}</strong></div>
      </div>
    </div>
    <div class="print-section">
      <h3>Common Issues</h3>
      <div>${(d.issuesChecked||[]).map(x=>`• ${x}`).join('<br/>') || '<em>None selected</em>'}</div>
      ${d.otherIssues ? `<div style="margin-top:8px;white-space:pre-wrap">${d.otherIssues}</div>` : ''}
    </div>
    <div class="print-section">
      <h3>Notes</h3>
      <div style="white-space:pre-wrap">${d.notes || '-'}</div>
    </div>
    <div class="print-section print-values">
      <div class="box"><div>Wholesale Offer</div><div style="font-weight:800;font-size:20px">${currency(vals.wholesale)}</div></div>
      <div class="box"><div>Retail Asking</div><div style="font-weight:800;font-size:20px">${currency(vals.retail)}</div></div>
      <div class="box"><div>Expected Front-End Gross</div><div style="font-weight:800;font-size:20px">${currency(vals.gross)}</div></div>
    </div>
  `;
}

function saveLocal(){
  const data = gatherForm();
  localStorage.setItem('appraisal:last', JSON.stringify(data));
  alert('Saved this appraisal in your browser.');
}
function loadLocal(){
  const raw = localStorage.getItem('appraisal:last');
  if(!raw){ alert('No saved appraisal found.'); return;}
  const d = JSON.parse(raw);
  $('#vin').value = d.vin||'';
  $('#year').value = d.year||'';
  $('#make').value = d.make||'';
  $('#model').value = d.model||'';
  $('#trim').value = d.trim||'';
  $('#mileage').value = d.mileage||'';
  $('#trans').value = d.trans||'';
  $('#drivetrain').value = d.drivetrain||'';
  $('#notes').value = d.notes||'';
  document.querySelectorAll('.ci').forEach(el => el.checked = (d.issuesChecked||[]).includes(el.value));
  $('#otherIssues').value = d.otherIssues||'';
  $('#condition').value = d.condition||'Good';
  $('#recon').value = d.recon||'';
  $('#otherCosts').value = d.otherCosts||'';
  $('#profit').value = d.profit||'';
}

function clearForm(){
  if(!confirm('Clear all fields?')) return;
  document.querySelectorAll('input, textarea').forEach(el => {
    if(el.type === 'file') el.value = null;
    else el.value = '';
  });
  document.querySelectorAll('select').forEach(el => el.value='';
  );
  document.querySelectorAll('.ci').forEach(el => el.checked=false);
  $('#condition').value = 'Good';
  $('#retail').textContent = '$—';
  $('#wholesale').textContent = '$—';
  $('#gross').textContent = '$—';
}

function printPdf(){ fillPrint(); window.print(); }

document.addEventListener('DOMContentLoaded', () => {
  document.querySelector('#suggestIssues').addEventListener('click', suggestIssues);
  document.querySelector('#calcBtn').addEventListener('click', calcValues);
  document.querySelector('#saveLocal').addEventListener('click', saveLocal);
  document.querySelector('#loadLocal').addEventListener('click', loadLocal);
  document.querySelector('#clearForm').addEventListener('click', clearForm);
  document.querySelector('#printPdf').addEventListener('click', printPdf);
});

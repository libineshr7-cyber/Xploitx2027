(function () {
  'use strict';

  function setAlert(message, type) {
    const banner = document.getElementById('intl-alert-banner');
    if (!banner) return;
    if (!message) {
      banner.classList.add('hidden');
      banner.textContent = '';
      return;
    }
    banner.className = 'p-3 mb-4 rounded-xl text-xs font-semibold ' + (
      type === 'error'
        ? 'bg-red-50 border border-red-200 text-red-900'
        : 'bg-blue-50 border border-blue-200 text-blue-900'
    );
    banner.textContent = message;
  }

  function updateIntlFeeSummary() {
    const sel = document.getElementById('intlTeamSize');
    const out = document.getElementById('intl-fee-summary');
    if (!sel || !out) return;
    const n = parseInt(sel.value, 10) || 1;
    out.textContent = `Planned Fee: $5 × ${n} Member${n > 1 ? 's' : ''} = $${n * 5} USD (Payment Opening Soon)`;
  }

  async function handleInternationalWaitlistSubmit(e) {
    e.preventDefault();
    setAlert('');

    const name = (document.getElementById('intlLeaderName')?.value || '').trim();
    const country = (document.getElementById('intlCountry')?.value || '').trim();
    const email = (document.getElementById('intlEmail')?.value || '').trim();
    const organization = (document.getElementById('intlInstitution')?.value || '').trim();
    const teamSize = document.getElementById('intlTeamSize')?.value || '4';
    const roleType = document.getElementById('intlRoleType')?.value || 'Student';

    if (!name || name.length < 2 || !country || !email) {
      setAlert('Please enter your name, country, and a valid email address.', 'error');
      return;
    }

    const btn = document.getElementById('btn-submit-intl');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving Waitlist Entry...';
    }

    try {
      const resp = await fetch('/api/international/interest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          country,
          organization,
          teamSize,
          roleType
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setAlert(data.error || 'Could not save waitlist registration. Please check your details.', 'error');
        return;
      }

      const form = document.getElementById('intl-interest-form');
      const successBox = document.getElementById('intl-success-msg');
      const detailOut = document.getElementById('intl-confirmed-details');
      if (form) form.style.display = 'none';
      if (detailOut) {
        detailOut.textContent = data.message || 'Interest registered! We will notify you when International Online registration and payments open.';
      }
      if (successBox) successBox.classList.remove('hidden');
    } catch (_) {
      setAlert('Network error while connecting to the waitlist server. Please retry.', 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const sizeSelect = document.getElementById('intlTeamSize');
    if (sizeSelect) {
      sizeSelect.addEventListener('change', updateIntlFeeSummary);
      updateIntlFeeSummary();
    }

    const form = document.getElementById('intl-interest-form');
    if (form) {
      form.addEventListener('submit', handleInternationalWaitlistSubmit);
    }
  });
})();
